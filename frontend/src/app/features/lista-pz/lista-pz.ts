import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TableModule } from '@openng/optimus-ui/table';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { catchError, map, of } from 'rxjs';
import { SIOResourcesService, TriageColorDTO } from '../../core/api';
import { Admissions } from '../../core/admissions/admissions';
import { Row } from '../../core/directives/row';
import { StatoSelect } from '../../ui/stato-select/stato-select';

@Component({
  imports: [TableModule, Button, InputText, Tooltip, RouterLink, DatePipe, Row, StatoSelect],
  selector: 'sio-lista-pz',
  styleUrl: './lista-pz.css',
  templateUrl: './lista-pz.html',
})
export class ListaPz {
  protected readonly admService = inject(Admissions);

  protected readonly triageColors = toSignal(
    inject(SIOResourcesService).getTriageColors().pipe(
      map((res) => [...(res.data ?? [])].sort((a, b) => a.priority - b.priority)),
      catchError(() => of<TriageColorDTO[]>([])),
    ),
    { initialValue: [] },
  );

  protected readonly searchTerm = signal('');
  protected readonly selectedColor = signal<string | null>(null);

  protected readonly filtered = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const color = this.selectedColor();
    return this.admService.listaPz().filter((adm) => {
      if (color && adm.codiceColore.code !== color) return false;
      if (!term) return true;
      const p = adm.patient;
      return [`${p.cognome} ${p.nome}`, `${p.nome} ${p.cognome}`, p.codiceFiscale, adm.braccialetto]
        .some((field) => field.toLowerCase().includes(term));
    });
  });

  protected readonly hasFilters = computed(() => this.searchTerm().trim() !== '' || this.selectedColor() !== null);

  protected countFor(code: string): number {
    return this.admService.listaPz().filter((adm) => adm.codiceColore.code === code).length;
  }

  protected onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.selectedColor.set(null);
  }
}
