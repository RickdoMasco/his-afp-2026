import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TableModule } from '@openng/optimus-ui/table';
import { Button } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { Admissions } from '../../core/admissions/admissions';
import { Row } from '../../core/directives/row';
import { StatoSelect } from '../../ui/stato-select/stato-select';

@Component({
  imports: [TableModule, Button, Message, Tooltip, RouterLink, DatePipe, Row, StatoSelect],
  selector: 'sio-lista-pz',
  styleUrl: './lista-pz.css',
  templateUrl: './lista-pz.html',
})
export class ListaPz {
  protected readonly admService = inject(Admissions);
}
