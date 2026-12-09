import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Subject, Subscription, timer } from 'rxjs';
import { supabase } from './supabase.service';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService implements OnDestroy {

  public session$ = new BehaviorSubject<any>(null);

  private authSubscription: any;
  private realtimeChannel: any;

  public tabId = Math.random().toString(36).substring(2, 15) + Date.now().toString(36);

  private sessionStartedFor?: string;
  private registeredSessionId?: string;
  private logoutRunning = false;
  private tabDestroyed = false;

  private isMasterTab = false;
  private readonly MASTER_KEY = 'active_tab_master';
  private authChannel = new BroadcastChannel('auth_channel');

  private activity$ = new Subject<void>();
  private inactivityTimerSub?: Subscription;
  private readonly INACTIVITY_TIME = 30 * 60 * 1000; // 30 Minutos

  constructor(
    private router: Router,
    private zone: NgZone,
    private http: HttpClient
  ) {
    console.log('🚀 AUTH SERVICE CONFIGURADO | TAB ID:', this.tabId);
    this.initMasterTab();
    this.initBroadcast();
    this.initAuthListener();
    this.initInactivitySystem();
  }

  private initMasterTab() {
    const existing = localStorage.getItem(this.MASTER_KEY);
    if (!existing) {
      localStorage.setItem(this.MASTER_KEY, this.tabId);
      this.isMasterTab = true;
    } else {
      this.isMasterTab = existing === this.tabId;
    }

    window.addEventListener('storage', (e) => {
      if (e.key === this.MASTER_KEY && !e.newValue) {
        localStorage.setItem(this.MASTER_KEY, this.tabId);
        this.isMasterTab = true;
      }
    });
  }

  private initBroadcast() {
    this.authChannel.onmessage = (event) => {
      if (event.data === 'LOGOUT') {
        this.zone.run(() => this.onLogout());
      }
    };
  }

  private initAuthListener() {
    const { data } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (this.tabDestroyed) return;

        this.zone.run(async () => {
          this.session$.next(session);

          if (!session) {
            if (event === 'SIGNED_OUT') {
              this.onLogout();
            }
            return;
          }

          this.recordActivity();

          if (this.registeredSessionId === session.access_token) {
            return;
          }

          if (this.sessionStartedFor === session.user.id && event === 'TOKEN_REFRESHED') {
            return;
          }

          this.sessionStartedFor = session.user.id;
          await this.onSessionStart(session);
        });
      }
    );
    this.authSubscription = data.subscription;
  }

  private async onSessionStart(session: any) {
    await this.registerSession(session);
    
    this.startRealtime();

    setTimeout(() => {
      this.broadcastNuevaSesion();
    }, 300);
  }

  private broadcastNuevaSesion() {
    if (!this.realtimeChannel) return;

    const userId = this.session$.value?.user?.id;
    if (!userId) return;

    console.log(`[TAB ${this.tabId}] 📢 Emitiendo orden de cierre global...`);

    if (this.realtimeChannel.state === 'joined') {
      this.realtimeChannel.send({
        type: 'broadcast',
        event: 'nueva_sesion',
        payload: { activeTabId: this.tabId }
      });
      return;
    }

    console.warn(`[TAB ${this.tabId}] WebSocket ocupado/inestable ("${this.realtimeChannel.state}"). Aplicando Bypass HTTP Angular...`);
    
    const token = this.session$.value?.access_token;
    const url = `${environment.supabaseUrl}/realtime/v1/api/broadcast?apikey=${environment.supabaseKey}&eventsPerSecond=10&vsn=2.0.0`;

    const bodyPayload = {
      messages: [
        {
          topic: `pestaña_unica:${userId}`,
          event: 'nueva_sesion',
          payload: { activeTabId: this.tabId },
          private: false
        }
      ]
    };

    this.http.post(url, bodyPayload, {
      headers: {
        'apikey': environment.supabaseKey,
        'authorization': `Bearer ${token}`,
        'content-type': 'application/json'
      },
      responseType: 'text'
    }).subscribe({
      next: () => {
        console.log(`[TAB ${this.tabId}] ✅ Bypass HTTP Angular exitoso. Cierre forzado en camino.`);
      },
      error: (err) => {
        console.error(`[TAB ${this.tabId}] Error real en el bypass REST:`, err);
      }
    });
  }

  private async registerSession(session: any) {
    const sessionId = session.access_token;
    if (this.registeredSessionId === sessionId) return;
    this.registeredSessionId = sessionId;

    const { error } = await supabase.rpc('register_active_session', {
      p_user_id: session.user.id,
      p_session_id: session.access_token,
      p_email: session.user.email,
      p_tab_id: this.tabId,
      p_expires_at: new Date(Date.now() + this.INACTIVITY_TIME).toISOString().replace('Z', '+00')
    });

    if (error) {
      console.error('[🚫 REGISTER SESSION ERROR]', error);
      return;
    }
    console.log(`[TAB ${this.tabId}] Sesión registrada con éxito en Base de Datos`);
  }

  private startRealtime() {
    if (this.realtimeChannel) return;

    const userId = this.session$.value?.user?.id;
    if (!userId) return;

    this.realtimeChannel = supabase
      .channel(`pestaña_unica:${userId}`, {
        config: {
          broadcast: { self: true }
        }
      })
      .on('broadcast', { event: 'nueva_sesion' }, (payload) => {
        this.zone.run(() => this.handleRealtimeBroadcast(payload));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`[TAB ${this.tabId}] REALTIME BROADCAST CONECTADO Y ESCUCHANDO`);
        }
      });
  }

  private handleRealtimeBroadcast(payload: any) {
    const data = payload.payload;
    if (!data || !data.activeTabId) return;

    if (data.activeTabId !== this.tabId && !this.tabDestroyed) {
      console.warn(`[TAB ${this.tabId}] Cerrando esta sesión. Otra pestaña tomó el control.`);
      
      this.tabDestroyed = true;
      this.onLogout();
    }
  }

  private async onLogout() {
    this.stopRealtime();
    this.stopInactivity();

    if (this.session$.value !== null) {
      this.session$.next(null);
    }

    this.sessionStartedFor = undefined;
    this.registeredSessionId = undefined;

    this.zone.run(async () => {
      await this.router.navigate(['/login'], { replaceUrl: true });
    });
  }

  private stopRealtime() {
    if (!this.realtimeChannel) return;
    supabase.removeChannel(this.realtimeChannel);
    this.realtimeChannel = null;
    console.log(`[TAB ${this.tabId}] REALTIME DESCONECTADO`);
  }

  private initInactivitySystem() {
    this.activity$.subscribe(() => this.resetInactivityTimer());
    this.resetInactivityTimer();
  }

  private resetInactivityTimer() {
    this.inactivityTimerSub?.unsubscribe();
    this.inactivityTimerSub = timer(this.INACTIVITY_TIME).subscribe(async () => {
      if (!this.session$.value) return;
      console.warn(`[TAB ${this.tabId}] Inactividad detectada`);
      await this.logout();
    });
  }

  public recordActivity() {
    if (this.session$.value) {
      this.activity$.next();
    }
  }

  private stopInactivity() {
    this.inactivityTimerSub?.unsubscribe();
    this.inactivityTimerSub = undefined;
  }

  async logout() {
    if (this.logoutRunning) return;
    this.logoutRunning = true;

    try {
      this.stopRealtime();
      this.stopInactivity();

      this.authChannel.postMessage('LOGOUT');

      if (this.isMasterTab) {
        localStorage.removeItem(this.MASTER_KEY);
        await supabase.auth.signOut();
      }
      
      await this.onLogout();
    } catch (err) {
      console.error('Error durante el logout:', err);
    } finally {
      this.logoutRunning = false;
    }
  }

  async signIn(email: string, pass: string) {
    return await supabase.auth.signInWithPassword({
      email,
      password: pass
    });
  }

  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  }

  async getUser() {
    const s = await this.getSession();
    return s?.user ?? null;
  }

  ngOnDestroy() {
    this.authSubscription?.unsubscribe();
    this.stopRealtime();
    this.stopInactivity();
    this.authChannel.close();
  }
}