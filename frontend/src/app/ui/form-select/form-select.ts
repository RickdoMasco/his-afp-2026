import { afterRenderEffect, Component, ElementRef, effect, inject, input, model } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import { Select } from '@openng/optimus-ui/select';

/**
 * p-select usable with Signal Forms `[formField]`.
 * p-select inherits `pattern`, `min`, `max` and `maxlength` inputs typed for native inputs,
 * which clash with the field state that `[formField]` binds, so it is wrapped here.
 */
@Component({
  imports: [Select, ReactiveFormsModule],
  selector: 'sio-form-select',
  template: `
    <p-select
      [formControl]="control"
      [options]="options()"
      [optionLabel]="optionLabel()"
      [optionValue]="optionValue()"
      [placeholder]="placeholder()"
      [filter]="filter()"
      [filterBy]="optionLabel()"
      [ariaLabelledBy]="ariaLabelledBy()"
      [invalid]="invalid() && touched()"
      appendTo="body"
      class="w-full"
      (onBlur)="touched.set(true)"
    />
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
})
export class FormSelect implements FormValueControl<string> {
  readonly value = model<string>('');
  readonly touched = model<boolean>(false);
  readonly invalid = input<boolean>(false);
  readonly disabled = input<boolean>(false);

  readonly options = input.required<object[]>();
  readonly optionLabel = input<string>('label');
  readonly optionValue = input<string>('value');
  readonly placeholder = input<string>('Seleziona');
  readonly filter = input<boolean>(false);
  readonly ariaLabelledBy = input.required<string>();
  /** Id of the element holding this field's error message. */
  readonly ariaDescribedBy = input<string | null>(null);

  protected readonly control = new FormControl<string>('', { nonNullable: true });
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      const value = this.value() ?? '';
      if (this.control.value !== value) this.control.setValue(value, { emitEvent: false });
    });
    // p-select has no describedby input: set it on the focusable combobox once rendered.
    afterRenderEffect(() => {
      const combobox = this.#host.nativeElement.querySelector('[role="combobox"]');
      const describedBy = this.ariaDescribedBy();
      const invalid = this.invalid() && this.touched();
      if (!combobox) return;
      if (describedBy) combobox.setAttribute('aria-describedby', describedBy);
      if (invalid) combobox.setAttribute('aria-invalid', 'true');
      else combobox.removeAttribute('aria-invalid');
    });
    effect(() => {
      if (this.disabled()) this.control.disable({ emitEvent: false });
      else this.control.enable({ emitEvent: false });
    });
    this.control.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => this.value.set(v ?? ''));
  }

  /** Called by Signal Forms, e.g. to move focus to the first invalid field on submit. */
  focus(options?: FocusOptions): void {
    this.#host.nativeElement.querySelector<HTMLElement>('[role="combobox"]')?.focus(options);
  }
}
