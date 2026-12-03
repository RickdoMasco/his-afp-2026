import { Component, computed, inject, signal } from '@angular/core';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FieldTree, form, FormField, FormRoot, maxLength, pattern, required } from '@angular/forms/signals';
import { MessageService } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { catchError, finalize, firstValueFrom, map, Observable, of } from 'rxjs';
import {
  AdmissionsService,
  ArrivalModeDTO,
  PathologiesDTO,
  PathologiesService,
  PatientsDTO,
  PatientsService,
  SIOResourcesService,
  TriageColorDTO,
} from '../../core/api';
import { Admissions } from '../../core/admissions/admissions';
import { FormSelect } from '../../ui/form-select/form-select';
import { HANDLED_STATUSES } from '../../core/interceptor/http-error-interceptor';

/** Case-insensitive while typing; the value is upper-cased before it is sent. */
const CF_PATTERN = /^[A-Za-z0-9]{16}$/;

interface PatientModel {
  id: number | null;
  codiceFiscale: string;
  nome: string;
  cognome: string;
  dataNascita: string;
  /** 'M', 'F', or '' until chosen. */
  sex: string;
  indirizzoVia: string;
  indirizzoCivico: string;
  comune: string;
  provincia: string;
}

interface AccettazioneModel {
  patient: PatientModel;
  patologiaCode: string;
  codiceColore: string;
  modalitaArrivoCode: string;
  noteTriage: string;
}

type PatientLookup = 'idle' | 'searching' | 'found' | 'new';

function emptyModel(): AccettazioneModel {
  return {
    patient: {
      id: null,
      codiceFiscale: '',
      nome: '',
      cognome: '',
      dataNascita: '',
      sex: '',
      indirizzoVia: '',
      indirizzoCivico: '',
      comune: '',
      provincia: '',
    },
    patologiaCode: '',
    codiceColore: '',
    modalitaArrivoCode: '',
    noteTriage: '',
  };
}

function listOrEmpty<T>(source: Observable<{ data?: T[] | null }>): Observable<T[]> {
  return source.pipe(
    map((res) => res.data ?? []),
    catchError(() => of<T[]>([])),
  );
}

@Component({
  imports: [FormRoot, FormField, Button, InputText, Tag, FormSelect],
  selector: 'sio-accettazione',
  styleUrl: './accettazione.css',
  templateUrl: './accettazione.html',
})
export class Accettazione {
  readonly #patientsApi = inject(PatientsService);
  readonly #admissionsApi = inject(AdmissionsService);
  readonly #admissions = inject(Admissions);
  readonly #messages = inject(MessageService);
  readonly #router = inject(Router);

  protected readonly pathologies = toSignal(listOrEmpty<PathologiesDTO>(inject(PathologiesService).getAllPathologies()), {
    initialValue: [],
  });
  protected readonly triageColors = toSignal(
    listOrEmpty<TriageColorDTO>(inject(SIOResourcesService).getTriageColors()).pipe(
      map((colors) => [...colors].sort((a, b) => a.priority - b.priority)),
    ),
    { initialValue: [] },
  );
  protected readonly triageOptions = computed(() =>
    this.triageColors().map((c) => ({ value: c.code, label: `${c.priority} · ${c.displayName}` })),
  );
  protected readonly arrivalModes = toSignal(listOrEmpty<ArrivalModeDTO>(inject(SIOResourcesService).getArrivalModes()), {
    initialValue: [],
  });

  protected readonly sexOptions = [
    { value: 'F', label: 'Femmina' },
    { value: 'M', label: 'Maschio' },
  ];

  protected readonly lookup = signal<PatientLookup>('idle');
  readonly #model = signal<AccettazioneModel>(emptyModel());

  protected readonly admissionForm = form(
    this.#model,
    (path) => {
      required(path.patient.codiceFiscale, { message: 'Inserisci il codice fiscale.' });
      pattern(path.patient.codiceFiscale, CF_PATTERN, {
        message: 'Il codice fiscale ha 16 caratteri, solo lettere e cifre.',
      });
      maxLength(path.patient.codiceFiscale, 16, { message: 'Il codice fiscale ha 16 caratteri.' });
      required(path.patient.nome, { message: 'Inserisci il nome.' });
      maxLength(path.patient.nome, 100, { message: 'Massimo 100 caratteri.' });
      required(path.patient.cognome, { message: 'Inserisci il cognome.' });
      maxLength(path.patient.cognome, 100, { message: 'Massimo 100 caratteri.' });
      required(path.patient.dataNascita, { message: 'Inserisci la data di nascita.' });
      required(path.patient.sex, { message: 'Indica il sesso.' });
      maxLength(path.patient.indirizzoVia, 150, { message: 'Massimo 150 caratteri.' });
      maxLength(path.patient.indirizzoCivico, 10, { message: 'Massimo 10 caratteri.' });
      maxLength(path.patient.comune, 100, { message: 'Massimo 100 caratteri.' });
      maxLength(path.patient.provincia, 2, { message: 'Sigla di 2 lettere, ad esempio TN.' });
      pattern(path.patient.provincia, /^([A-Za-z]{2})?$/, { message: 'Sigla di 2 lettere, ad esempio TN.' });
      required(path.patologiaCode, { message: 'Scegli la patologia.' });
      required(path.codiceColore, { message: 'Scegli il codice triage.' });
      required(path.modalitaArrivoCode, { message: 'Scegli la modalità di arrivo.' });
      maxLength(path.noteTriage, 1000, { message: 'Massimo 1000 caratteri.' });
    },
    {
      submission: {
        action: async () => {
          await this.#accetta();
          return undefined;
        },
        // errorSummary follows declaration order, so this is the first invalid field on screen.
        onInvalid: (root) => root().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );

  /** First error message of a field, once the user has left it or tried to submit. */
  protected errorOf<T>(field: FieldTree<T>): string | null {
    const state = field();
    if (!state.touched() || !state.invalid()) return null;
    return state.errors()[0]?.message ?? 'Valore non valido.';
  }

  /** A new fiscal code invalidates the previous lookup and the patient id it brought in. */
  protected onCfInput(): void {
    if (this.lookup() === 'idle') return;
    this.lookup.set('idle');
    this.#model.update((m) => ({ ...m, patient: { ...m.patient, id: null } }));
  }

  protected cercaPaziente(): void {
    const cfField = this.admissionForm.patient.codiceFiscale;
    cfField().markAsTouched();
    if (cfField().invalid()) return;

    const cf = this.#model().patient.codiceFiscale.toUpperCase();
    this.lookup.set('searching');
    this.#patientsApi
      .getPatientByFiscalCode(cf, 'body', false, { context: new HttpContext().set(HANDLED_STATUSES, [404]) })
      .pipe(finalize(() => this.lookup.update((s) => (s === 'searching' ? 'idle' : s))))
      .subscribe({
        next: (res) => {
          const p = res.data;
          if (!p) {
            this.lookup.set('new');
            return;
          }
          this.#model.update((m) => ({
            ...m,
            patient: {
              id: p.id ?? null,
              codiceFiscale: p.codiceFiscale,
              nome: p.nome,
              cognome: p.cognome,
              dataNascita: p.dataNascita,
              sex: p.sex,
              indirizzoVia: p.indirizzoVia ?? '',
              indirizzoCivico: p.indirizzoCivico ?? '',
              comune: p.comune ?? '',
              provincia: p.provincia ?? '',
            },
          }));
          this.lookup.set('found');
        },
        error: (err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 404) {
            this.lookup.set('new');
          }
        },
      });
  }

  protected annulla(): void {
    this.#model.set(emptyModel());
    this.admissionForm().reset();
    this.lookup.set('idle');
  }

  async #accetta(): Promise<void> {
    const m = this.#model();
    const p = m.patient;
    const patient: PatientsDTO = {
      ...(p.id !== null ? { id: p.id } : {}),
      codiceFiscale: p.codiceFiscale.toUpperCase(),
      nome: p.nome.trim(),
      cognome: p.cognome.trim(),
      dataNascita: p.dataNascita,
      sex: p.sex as PatientsDTO.SexEnum,
      indirizzoVia: p.indirizzoVia.trim() || undefined,
      indirizzoCivico: p.indirizzoCivico.trim() || undefined,
      comune: p.comune.trim() || undefined,
      provincia: p.provincia.trim().toUpperCase() || undefined,
    };

    try {
      const res = await firstValueFrom(
        this.#admissionsApi.accettaPaziente({
          patient,
          patologiaCode: m.patologiaCode,
          codiceColore: m.codiceColore,
          modalitaArrivoCode: m.modalitaArrivoCode,
          noteTriage: m.noteTriage.trim() || undefined,
        }),
      );
      this.#messages.add({
        severity: 'success',
        summary: 'Paziente accettato',
        detail: `${patient.cognome} ${patient.nome}, braccialetto ${res.data?.braccialetto ?? ''}.`,
      });
      this.annulla();
      this.#admissions.fetchAdmissions();
      await this.#router.navigate(['/lista-pz']);
    } catch {
      // The HTTP error interceptor already shows the failure; the form keeps its data for a retry.
    }
  }
}
