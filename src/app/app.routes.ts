import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layout/public-layout/public-layout.component';
import { AuthShellComponent } from './layout/auth-shell/auth-shell.component';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { authGuard } from './security/auth.guard';
import { anonymousGuard } from './security/anonymous.guard';

export const routes: Routes = [
  {
    path: 'panel',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    data: { roles: ['ADMINISTRADOR', 'PROPIETARIO'] },
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./page/panel/panel-overview/panel-overview.page').then((m) => m.PanelOverviewPage)
      },
      {
        path: 'locales',
        canActivate: [authGuard],
        data: { roles: ['PROPIETARIO'] },
        loadComponent: () =>
          import('./page/panel/owner-locals/owner-locals.page').then((m) => m.OwnerLocalsPage)
      },
      {
        path: 'reservas',
        canActivate: [authGuard],
        data: { roles: ['PROPIETARIO'] },
        loadComponent: () =>
          import('./page/panel/owner-reservations/owner-reservations.page').then((m) => m.OwnerReservationsPage)
      },
      {
        path: 'solicitudes-propietario',
        canActivate: [authGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () => import('./page/panel/admin-owner-applications/admin-owner-applications.page')
          .then((m) => m.AdminOwnerApplicationsPage)
      },
      {
        path: 'locales-pendientes',
        canActivate: [authGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () =>
          import('./page/panel/admin-local-approvals/admin-local-approvals.page').then((m) => m.AdminLocalApprovalsPage)
      },
      {
        path: 'pagos-pendientes',
        canActivate: [authGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () =>
          import('./page/panel/admin-payments/admin-payments.page').then((m) => m.AdminPaymentsPage)
      },
      {
        path: 'servicios',
        canActivate: [authGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () =>
          import('./page/panel/admin-services/admin-services.page').then((m) => m.AdminServicesPage)
      }
    ]
  },
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./page/home/home-page').then((m) => m.HomePageComponent)
      },
      {
        path: 'local/:idLocal',
        loadComponent: () =>
          import('./page/local-detail/local-detail.page').then((m) => m.LocalDetailPage)
      },
      {
        path: 'publicar-local',
        canActivate: [authGuard],
        data: { roles: ['CLIENTE', 'PROPIETARIO'] },
        loadComponent: () =>
          import('./page/user/owner-application/owner-application.page').then((m) => m.OwnerApplicationPage)
      },
      {
        path: 'mis-reservas',
        canActivate: [authGuard],
        data: { roles: ['CLIENTE', 'PROPIETARIO', 'ADMINISTRADOR'] },
        loadComponent: () =>
          import('./page/reservations/my-reservations/my-reservations.page').then((m) => m.MyReservationsPage)
      }
    ]
  },
  {
    path: '',
    component: AuthShellComponent,
    canActivate: [anonymousGuard],
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./page/user/user-login/user-login').then((m) => m.UserLoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./page/user/user-register/user-register').then((m) => m.UserRegisterComponent)
      }

    ]
  }
];
