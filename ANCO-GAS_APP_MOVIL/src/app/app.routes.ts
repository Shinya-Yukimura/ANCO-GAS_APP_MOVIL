import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.page').then(m => m.LoginPage)
  },

  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout.page').then(m => m.MainLayoutPage),
    children: [

      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/home/home.page').then(m => m.HomePage)
      },

      {
        path: 'usuarios',
        loadComponent: () =>
          import('./pages/usuarios/usuarios.page').then(m => m.UsuariosPage)
      },

      {
        path: 'inventario',
        loadComponent: () =>
          import('./pages/inventario/inventario.page').then(m => m.InventarioPage)
      },

      {
        path: 'ventas',
        loadComponent: () =>
          import('./pages/ventas/ventas.page').then(m => m.VentasPage)
      }
    ]
  },

  {
    path: '**',
    redirectTo: 'app'
  }
];
