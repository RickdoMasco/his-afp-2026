import { ErrorHandler, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

/** Logs uncaught errors with a tag; HTTP errors are already shown to the user by the interceptor. */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      console.error('[SIO RSP]', error);
    } else if (error instanceof Error) {
      console.error('[SIO GEH]', error);
    } else {
      console.error('[SIO]', error);
    }
  }
}
