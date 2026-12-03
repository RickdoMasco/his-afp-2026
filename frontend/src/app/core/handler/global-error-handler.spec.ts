import { HttpErrorResponse } from '@angular/common/http';
import { GlobalErrorHandler } from './global-error-handler';

describe('GlobalErrorHandler', () => {
  it('should tag HTTP errors and other errors differently', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const handler = new GlobalErrorHandler();

    handler.handleError(new HttpErrorResponse({ status: 500 }));
    handler.handleError(new Error('boom'));

    expect(spy.mock.calls.map((c) => c[0])).toEqual(['[SIO RSP]', '[SIO GEH]']);
    spy.mockRestore();
  });
});
