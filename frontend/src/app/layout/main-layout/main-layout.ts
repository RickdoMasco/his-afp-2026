import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from '@openng/optimus-ui/toast';
import { Header } from '../../ui/header/header';
import { Sidebar } from '../../ui/sidebar/sidebar';

@Component({
  imports: [Header, Sidebar, RouterOutlet, Toast],
  selector: 'sio-main-layout',
  styleUrl: './main-layout.css',
  templateUrl: './main-layout.html',
})
export class MainLayout {}
