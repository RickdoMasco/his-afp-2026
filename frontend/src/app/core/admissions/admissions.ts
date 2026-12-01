import { inject, Service, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AdmissionResponseDTO, AdmissionsService } from '../api';

export type AdmissionStato = AdmissionResponseDTO.StatoEnum;

@Service()
export class Admissions {
  readonly #admissionsApi = inject(AdmissionsService);

  readonly #listaPz = signal<AdmissionResponseDTO[]>([]);
  readonly listaPz = this.#listaPz.asReadonly();

  readonly #loading = signal<boolean>(false);
  readonly loading = this.#loading.asReadonly();

  readonly #error = signal<string | null>(null);
  readonly error = this.#error.asReadonly();

  readonly #updatingId = signal<number | null>(null);
  readonly updatingId = this.#updatingId.asReadonly();

  readonly #updateError = signal<string | null>(null);
  readonly updateError = this.#updateError.asReadonly();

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
          this.#error.set('Impossibile caricare la lista pazienti. Controlla che il backend sia attivo e riprova.');
        },
      });
  }

  /**
   * Changes the clinical state of an admission. A discharged (DIM) admission
   * leaves the active list; any other state replaces the row in place.
   * On failure the row is replaced by a copy, so selects bound to it reset.
   */
  public changeStato(admission: AdmissionResponseDTO, stato: AdmissionStato): void {
    if (stato === admission.stato) {
      return;
    }
    this.#updatingId.set(admission.id);
    this.#updateError.set(null);
    this.#admissionsApi.updateStato(admission.id, stato)
      .pipe(finalize(() => this.#updatingId.set(null)))
      .subscribe({
        next: (res) => {
          const updated: AdmissionResponseDTO | undefined = res.data;
          if (!updated) {
            return;
          }
          this.#listaPz.update((list) =>
            updated.stato === 'DIM'
              ? list.filter((a) => a.id !== updated.id)
              : list.map((a) => (a.id === updated.id ? updated : a)),
          );
        },
        error: () => {
          this.#listaPz.update((list) => list.map((a) => (a.id === admission.id ? { ...a } : a)));
          this.#updateError.set(`Stato del braccialetto ${admission.braccialetto} non aggiornato. Riprova.`);
        },
      });
  }
}
