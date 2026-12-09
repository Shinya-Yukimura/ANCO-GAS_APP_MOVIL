import {
  Component,
  inject,
  OnInit,
  HostListener
} from '@angular/core';

import {
  IonApp,
  IonRouterOutlet
} from '@ionic/angular/standalone';

import {
  AuthService
} from './core/services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [
    IonApp,
    IonRouterOutlet
  ]
})
export class AppComponent implements OnInit {

  private authService = inject(AuthService);

  ngOnInit() {
    console.log(
      '🚀 Aplicación inicializada con ecosistema de autenticación reactivo y control de inactividad.'
    );
    
  }

  @HostListener('window:mousemove')
  @HostListener('window:keypress')
  @HostListener('window:click')
  @HostListener('window:touchstart')
  @HostListener('window:scroll')
  onUserActivity() {
    this.authService.recordActivity();
  }
}