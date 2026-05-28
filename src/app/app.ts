import { Component } from '@angular/core';
import { DashboardComponent } from './components/dashboard';
import { InventarioTablaComponent } from './components/inventario-tabla';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DashboardComponent, InventarioTablaComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
