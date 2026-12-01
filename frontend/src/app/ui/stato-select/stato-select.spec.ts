import { TestBed } from '@angular/core/testing';
import { AdmissionResponseDTO } from '../../core/api';
import { StatoSelect } from './stato-select';

const admission = {
  id: 1,
  braccialetto: 'TEST-0001',
  dataOraIngresso: '2026-12-01T08:10:00',
  stato: 'VIS',
  updatedAt: '2026-12-01T08:10:00',
} as AdmissionResponseDTO;

describe('StatoSelect', () => {
  it('should show the state of the admission', async () => {
    const fixture = TestBed.createComponent(StatoSelect);
    fixture.componentRef.setInput('admission', admission);
    fixture.componentRef.setInput('label', 'Stato di prova');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('In visita');
  });
});
