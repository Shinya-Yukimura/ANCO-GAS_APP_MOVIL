import { Component, OnInit, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';

import {
  IonSplitPane,
  IonMenu,
  IonContent,
  IonList,
  IonMenuToggle,
  IonItem,
  IonIcon,
  IonLabel,
  IonRouterOutlet
} from '@ionic/angular/standalone';

import { addIcons } from 'ionicons';

import {
  homeOutline,
  peopleOutline,
  cashOutline,
  cubeOutline,
  logOutOutline,
  addOutline
} from 'ionicons/icons';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.page.html',
  styleUrls: ['./main-layout.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    IonSplitPane,
    IonMenu,
    IonContent,
    IonList,
    IonMenuToggle,
    IonItem,
    IonIcon,
    IonLabel,
    IonRouterOutlet
  ]
})
export class MainLayoutPage implements OnInit, OnDestroy {

  tituloActual = 'Dashboard';

  private router = inject(Router);
  private authService = inject(AuthService);

  private navSub?: Subscription;

  constructor() {

    addIcons({
      homeOutline,
      peopleOutline,
      cashOutline,
      cubeOutline,
      logOutOutline,
      addOutline
    });

  }

  ngOnInit() {

    this.actualizarTitulo(this.router.url);

    this.navSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.actualizarTitulo(event.urlAfterRedirects || event.url);
      });

  }

  ngOnDestroy() {
    this.navSub?.unsubscribe();
  }

  private actualizarTitulo(url: string) {

    if (url.includes('dashboard')) {

      this.tituloActual = 'Dashboard Principal';

    } else if (url.includes('usuarios')) {

      this.tituloActual = 'Gestión de Usuarios';

    } else if (url.includes('inventario')) {

      this.tituloActual = 'Control de Inventario';

    } else if (url.includes('ventas')) {

      this.tituloActual = 'Control de Ventas';

    } else {

      this.tituloActual = 'Estación de Servicio';

    }
  }

  async onLogout() {

    try {

      await this.authService.logout();

      this.router.navigateByUrl('/login', {
        replaceUrl: true
      });

    } catch (err) {

      console.error('Error logout:', err);

    }
  }
}
