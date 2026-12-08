import { Routes } from '@angular/router';

import {
  ERROR_CODES,
  ERROR_PAGES,
} from './shared/pages/error-page/error-page.config';

const loadErrorPage = () =>
  import('./shared/pages/error-page/error-page')
    .then(m => m.ErrorPage);

const errorRoutes: Routes = ERROR_CODES.map(code => ({
  path: String(code),
  loadComponent: loadErrorPage,
  data: { code },
  title: `${code} - ${ERROR_PAGES[code].title}`,
}));

export const routes: Routes = [

  // Authentication routes (upcoming)

  // Protected user routes (upcoming)

  // Admin routes (upcoming)

  // Error routes
  ...errorRoutes,

  // Wildcard route must remain last
  {
    path: '**',
    loadComponent: loadErrorPage,
    data: { code: 404 },
    title: '404 - Page Not Found',
  },
];