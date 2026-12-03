import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from '@openng/optimus-ui/api';
import { Accettazione } from './accettazione';

describe('Accettazione', () => {
  let fixture: ComponentFixture<Accettazione>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Accettazione],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), MessageService],
    }).compileComponents();

    fixture = TestBed.createComponent(Accettazione);
    await fixture.whenStable();
  });

  it('should not send the admission while required fields are empty', async () => {
    const submit: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="submit"]');
    submit.click();
    await fixture.whenStable();

    TestBed.inject(HttpTestingController).expectNone((req) => req.method === 'POST');
    expect(fixture.nativeElement.textContent).toContain('Inserisci il codice fiscale.');
  });
});
