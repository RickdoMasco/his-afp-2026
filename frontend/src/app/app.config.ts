import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withErrorBoundaries } from '@angular/router';
import { routes } from './app.routes';
import { provideOptimus } from '@openng/optimus-ui/config';
import { MessageService } from '@openng/optimus-ui/api';
import Aura from '@openng/optimus-ui-themes/aura';
import { provideApi } from './core/api';
import { environment } from '../environments/environment';
import { httpErrorInterceptor } from './core/interceptor/http-error-interceptor';
import { GlobalErrorHandler } from './core/handler/global-error-handler';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withErrorBoundaries()
    ),
    provideOptimus({
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.my-app-dark',
        },
      },
    }),
    provideHttpClient(withInterceptors([httpErrorInterceptor])),
    provideApi(environment.apiUrl),
    MessageService,
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ],
};
