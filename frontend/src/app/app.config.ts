import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';

import { provideRouter } from '@angular/router';

import {
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';

import { routes } from './app.routes';

import { authInterceptor } from './core/interceptors/auth.interceptor';
import { refreshInterceptor } from './core/interceptors/refresh.interceptor';
import { AuthFacade } from './core/facades/auth.facade';
import { errorInterceptor } from './core/interceptors/errorInterceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    provideRouter(routes),

    provideHttpClient(
      withInterceptors([
        errorInterceptor,
        authInterceptor,
        refreshInterceptor,
      ]),
    ),

    provideAppInitializer(() =>
      inject(AuthFacade).initialize(),
    ),
  ],
};