import { Component, effect, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { AdmissionResponseDTO } from '../../core/api';
import { AdmissionStato } from '../../core/admissions/admissions';

interface StatoOption {
  value: AdmissionStato;
  label: string;
}

/** Select for the clinical state of one admission row. */
@Component({
  imports: [Select, ReactiveFormsModule],
  selector: 'sio-stato-select',
  template: `
    <p-select
      [formControl]="control"
      [options]="options"
      optionLabel="label"
      optionValue="value"
      [ariaLabel]="label()"
      appendTo="body"
      class="w-full"
      (onChange)="statoChange.emit($event.value)"
    />
  `,
  // Aura marks focus with a primary-green border only (2.54:1 on white); the outline in text color is visible in both themes.
  styles: `
    :host {
      display: block;
      --p-select-focus-ring-width: 2px;
      --p-select-focus-ring-style: solid;
      --p-select-focus-ring-color: var(--p-text-color);
      --p-select-focus-ring-offset: 2px;
    }
  `,
})
export class StatoSelect {
  readonly admission = input.required<AdmissionResponseDTO>();
  readonly label = input.required<string>();
  readonly busy = input<boolean>(false);
  readonly statoChange = output<AdmissionStato>();

  protected readonly options: StatoOption[] = [
    { value: 'ATT', label: 'In attesa' },
    { value: 'VIS', label: 'In visita' },
    { value: 'OBI', label: 'Osservazione breve' },
    { value: 'RIC', label: 'Ricovero' },
    { value: 'DIM', label: 'Dimesso' },
  ];

  protected readonly control = new FormControl<AdmissionStato>('ATT', { nonNullable: true });

  constructor() {
    effect(() => {
      this.control.setValue(this.admission().stato, { emitEvent: false });
    });
    effect(() => {
      if (this.busy()) {
        this.control.disable({ emitEvent: false });
      } else {
        this.control.enable({ emitEvent: false });
      }
    });
  }
}
