import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { catchError, throwError } from 'rxjs';
import { ApiResponseVoid } from '../api';

/** HTTP statuses the caller handles itself, e.g. a 404 that means "not registered yet". No toast for these. */
export const HANDLED_STATUSES = new HttpContextToken<readonly number[]>(() => []);

type SioErrorPayload = Pick<ApiResponseVoid, 'status' | 'statusCode' | 'message' | 'errorCode'>;

function isSioErrorPayload(payload: unknown): payload is SioErrorPayload {
  return typeof payload === 'object' && payload !== null && 'status' in payload && 'statusCode' in payload;
}

/** Shows every failed HTTP call as a toast, then rethrows so callers can still react. */
export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const messages = inject(MessageService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || req.context.get(HANDLED_STATUSES).includes(err.status)) {
        return throwError(() => err);
      }

      if (err.status === 0) {
        messages.add({
          severity: 'error',
          summary: 'Server irraggiungibile',
          detail: 'Impossibile contattare i servizi del SIO. Verificare la connessione.',
        });
      } else if (isSioErrorPayload(err.error)) {
        const codeSuffix = err.error.errorCode ? ` (${err.error.errorCode})` : '';
        messages.add({
          severity: err.error.status === 'FAIL' ? 'warn' : 'error',
          summary: `Errore ${err.error.statusCode}${codeSuffix}`,
          detail: err.error.message ?? 'Operazione non riuscita.',
        });
      } else {
        messages.add({
          severity: 'error',
          summary: `Errore HTTP ${err.status}`,
          detail: HttpStatusCode[err.status] || 'Errore imprevisto durante la comunicazione col server.',
        });
      }

      return throwError(() => err);
    }),
  );
};
