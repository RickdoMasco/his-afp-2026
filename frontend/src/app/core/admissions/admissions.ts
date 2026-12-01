import { inject, Service, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AdmissionResponseDTO, AdmissionsService } from '../api';

@Service()
export class Admissions {
  readonly #admissionsApi = inject(AdmissionsService);

  readonly #listaPz = signal<AdmissionResponseDTO[]>([]);
  readonly listaPz = this.#listaPz.asReadonly();

  readonly #loading = signal<boolean>(false);
  readonly loading = this.#loading.asReadonly();

  readonly #error = signal<string | null>(null);
  readonly error = this.#error.asReadonly();

  constructor() {
    this.fetchAdmissions();
  }

  public fetchAdmissions(): void {
    this.#loading.set(true);
    this.#error.set(null);
    this.#admissionsApi.getActiveAdmissions()
      .pipe(finalize(() => this.#loading.set(false)))
      .subscribe({
        next: (res) => {
          this.#listaPz.set(res.data ?? []);
        },
        error: () => {
          this.#listaPz.set([]);
          this.#error.set('Impossibile caricare la lista pazienti.');
        },
      });
  }
}
