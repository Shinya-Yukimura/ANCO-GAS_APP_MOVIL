import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';

import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';

import { addIcons } from 'ionicons';
import {
  homeOutline,
  personOutline,
  personCircleOutline,
  cashOutline,
  cubeOutline,
  statsChartOutline,
  gridOutline,
  menuOutline,
  chevronBackOutline,
  logOutOutline,
  addCircleOutline,
  receiptOutline,
  eyeOutline,
  trashOutline,
  colorFillOutline
} from 'ionicons/icons';

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular({
      mode: 'md', 
      animated: true
    }),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(),
  ],
}).catch(err => console.error('Error durante el arranque de la aplicación:', err));

addIcons({
  homeOutline,
  personOutline,
  personCircleOutline,
  cashOutline,
  cubeOutline,
  statsChartOutline,
  gridOutline,
  menuOutline,
  chevronBackOutline,
  logOutOutline,
  addCircleOutline,
  receiptOutline,
  eyeOutline,
  trashOutline,
  colorFillOutline
});