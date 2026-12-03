import { inject, Service, signal } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { finalize } from 'rxjs';
import { AdmissionResponseDTO, AdmissionsService } from '../api';

export type AdmissionStato = AdmissionResponseDTO.StatoEnum;

export const STATO_LABELS: Record<AdmissionStato, string> = {
  ATT: 'In attesa',
  VIS: 'In visita',
  OBI: 'Osservazione breve',
  RIC: 'Ricovero',
  DIM: 'Dimesso',
};

@Service()
export class Admissions {
  readonly #admissionsApi = inject(AdmissionsService);
  readonly #messages = inject(MessageService);

  readonly #listaPz = signal<AdmissionResponseDTO[]>([]);
  readonly listaPz = this.#listaPz.asReadonly();

  readonly #loading = signal<boolean>(false);
  readonly loading = this.#loading.asReadonly();

  readonly #error = signal<string | null>(null);
  readonly error = this.#error.asReadonly();

  readonly #updatingId = signal<number | null>(null);
  readonly updatingId = this.#updatingId.asReadonly();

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
          this.#messages.add({
            severity: 'success',
            summary: 'Stato aggiornato',
            detail: `Braccialetto ${updated.braccialetto}: ${STATO_LABELS[updated.stato]}.`,
          });
        },
        // The HTTP error interceptor already shows the failure as a toast.
        error: () => {
          this.#listaPz.update((list) => list.map((a) => (a.id === admission.id ? { ...a } : a)));
        },
      });
  }
}
