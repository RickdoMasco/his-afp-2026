import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Admissions } from './admissions';

describe('Admissions', () => {
  let service: Admissions;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Admissions);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
