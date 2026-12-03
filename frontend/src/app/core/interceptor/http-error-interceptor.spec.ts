import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MessageService } from '@openng/optimus-ui/api';
import { httpErrorInterceptor } from './http-error-interceptor';

describe('httpErrorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let messages: MessageService;
  let added: unknown[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MessageService,
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    messages = TestBed.inject(MessageService);
    added = [];
    messages.messageObserver.subscribe((m) => added.push(m));
  });

  it('should toast a SIO FAIL payload as a warning', () => {
    http.get('/api/test').subscribe({ error: () => undefined });
    backend.expectOne('/api/test').flush(
      { status: 'FAIL', statusCode: 404, message: 'Paziente non trovato' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(added).toEqual([
      { severity: 'warn', summary: 'Errore 404', detail: 'Paziente non trovato' },
    ]);
  });

  it('should toast an unreachable server', () => {
    http.get('/api/test').subscribe({ error: () => undefined });
    backend.expectOne('/api/test').error(new ProgressEvent('error'), { status: 0 });

    expect(added).toEqual([expect.objectContaining({ summary: 'Server irraggiungibile' })]);
  });
});
