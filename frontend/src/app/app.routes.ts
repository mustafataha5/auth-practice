
import { Routes } from '@angular/router';

import {
  ERROR_CODES,
  ERROR_PAGES,
} from './shared/pages/error-page/error-page.config';

import { guestGuard } from './core/guards/guest.guard';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

// Shared error page loader
const loadErrorPage = () =>
  import('./shared/pages/error-page/error-page')
    .then(m => m.ErrorPage);

// Generate error routes dynamically
const errorRoutes: Routes = ERROR_CODES.map(code => ({
  path: String(code),
  loadComponent: loadErrorPage,
  data: { code },
  title: `${code} - ${ERROR_PAGES[code].title}`,
}));

export const routes: Routes = [

  // Default route
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },

  // ==========================================
  // Authentication routes
  // ==========================================

  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/login/login')
        .then(m => m.Login),
    title: 'Sign In - Auth Practice',
  },

  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/register/register')
        .then(m => m.Register),
    title: 'Create Account - Auth Practice',
  },

  // ==========================================
  // Public error routes
  // ==========================================

  ...errorRoutes,

  // ==========================================
  // Protected application layout
  // ==========================================

  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],

    loadComponent: () =>
      import('./shared/layouts/app-layout/app-layout')
        .then(m => m.AppLayout),

    children: [

      // User dashboard
      {
        path: 'dashboard',
        title: 'Dashboard - Auth Practice',
        data: {
          title: 'Dashboard',
        },
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard')
            .then(m => m.Dashboard),
      },

      // Profile route (upcoming)
      // User profile
      {
        path: 'profile',
        title: 'My Profile - Auth Practice',
        data: {
          title: 'My Profile',
        },
        loadComponent: () =>
          import('./features/profile/pages/profile/profile')
            .then(m => m.Profile),
      },
      // Admin routes (upcoming)
      // Administration overview
      // Administration users
      {
        path: 'admin/users',
        canActivate: [roleGuard],

        data: {
          title: 'Users',
          roles: ['admin'],
        },

        title: 'Users - Auth Practice',

        loadComponent: () =>
          import('./features/admin/users/users')
            .then(m => m.AdminUsers),
      },
      {
        path: 'admin',
        canActivate: [roleGuard],
        data: {
          title: 'Administration',
          roles: ['admin'],
        },
        title: 'Administration - Auth Practice',
        loadComponent: () =>
          import('./features/admin/dashboard/dashboard')
            .then(m => m.AdminDashboard),
      },

    ],
  },

  // ==========================================
  // Wildcard route — must remain last
  // ==========================================

  {
    path: '**',
    loadComponent: loadErrorPage,
    data: { code: 404 },
    title: '404 - Page Not Found',
  },
];
