import {
  Component,
  ViewChild,
  ElementRef,
  AfterViewInit,
  NgZone
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonIcon,
  ToastController
} from '@ionic/angular/standalone';

import { AuthService } from '../../core/services/auth.service';

import { addIcons } from 'ionicons';
import {
  mailOutline,
  lockClosedOutline,
  arrowForwardOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonIcon
  ]
})
export class LoginPage implements AfterViewInit {

  @ViewChild('bgVideo') video?: ElementRef<HTMLVideoElement>;

  email = '';
  password = '';
  showPassword = false;
  loading = false;
  errorMessage = '';

  constructor(
    private router: Router,
    private authService: AuthService,
    private zone: NgZone,
    private toastController: ToastController
  ) {
    addIcons({
      mailOutline,
      lockClosedOutline,
      arrowForwardOutline
    });
  }

  ngAfterViewInit() {
    const v = this.video?.nativeElement;
    if (!v) return;

    v.muted = true;
    v.play().catch(() => {
      setTimeout(() => {
        v.play().catch(() => console.log('El usuario requiere interactuar para reproducir el video.'));
      }, 500);
    });
  }

  ionViewDidLeave() {
    this.cleanVideo();
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  private cleanVideo() {
    const v = this.video?.nativeElement;
    if (v) {
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
  }

  async login() {
    if (this.loading) return;

    const email = this.email.trim();
    const password = this.password.trim();

    if (!email || !password) {
      this.errorMessage = 'Por favor, rellena todos los campos.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    try {
      const response = await this.authService.signIn(email, password);

      if (response?.error) {
        console.warn('Acceso denegado:', response.error.message);
        
        this.zone.run(() => {
          this.loading = false; 
        });

        const toast = await this.toastController.create({
          message: 'Correo o contraseña incorrectos.',
          duration: 3000,
          position: 'bottom',
          color: 'warning',
          buttons: [{ text: 'OK', role: 'cancel' }]
        });
        
        await toast.present();
        return;
      }

      if (response?.data?.user) {
        console.log('LOGIN OK:', response.data.user.id);

        this.cleanVideo();

        this.zone.run(async () => {
          await this.router.navigateByUrl('/home', {
            replaceUrl: true
          });
        });
      }

    } catch (error: any) {
      console.error('Error crítico en login:', error);
      this.errorMessage = error?.message || 'Error de conexión con el servidor.';
      this.zone.run(() => {
        this.loading = false;
      });
    }
  }
}