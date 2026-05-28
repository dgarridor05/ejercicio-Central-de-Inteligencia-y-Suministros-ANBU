import { Component, OnInit, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Suministro } from '../models/suministro';
import { InventarioService } from '../services/inventario.service';
import { ExportService } from '../services/export.service';

@Component({
  selector: 'app-inventario-tabla',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="anbu-table-container">
      
      <div class="table-toolbar">
        <div class="toolbar-title">
          <h3>📦 MANIFIESTO Y REGISTRO DE ARSENAL</h3>
          <p>Filtra, audita y gestiona los suministros del búnker principal</p>
        </div>
        <div class="toolbar-buttons">
          <button class="btn btn-primary" (click)="abrirModalCrear()">
            <span class="btn-icon">+</span> Registrar Suministro
          </button>
          <button class="btn btn-secondary" (click)="exportarExcel()">
            🟢 Exportar Excel
          </button>
          <button class="btn btn-secondary" (click)="exportarPdf()">
            🔴 Exportar PDF
          </button>
        </div>
      </div>

      <div class="filters-panel">
        <div class="filter-group">
          <label>Búsqueda Rápida</label>
          <input type="text" 
                 [(ngModel)]="filtroTexto" 
                 placeholder="Buscar por Nombre o ID..." 
                 class="form-control">
        </div>

        <div class="filter-group">
          <label>Categoría</label>
          <select [(ngModel)]="filtroCategoria" class="form-control">
            <option value="Todas">Todas las Categorías</option>
            <option value="Armamento">Armamento</option>
            <option value="Médico">Médico</option>
            <option value="Sigilo">Sigilo</option>
            <option value="Herramientas">Herramientas</option>
          </select>
        </div>

        <div class="filter-group">
          <label>Rango Requerido</label>
          <select [(ngModel)]="filtroRango" class="form-control">
            <option value="Todos">Todos los Rangos</option>
            <option value="Genin">Genin</option>
            <option value="Chunin">Chunin</option>
            <option value="Jonin">Jonin</option>
            <option value="Anbu">Anbu</option>
          </select>
        </div>

        <div class="filter-group">
          <div class="slider-header">
            <label>Precio Unitario Máx.</label>
            <span class="slider-value">{{ limitePrecio }} €</span>
          </div>
          <input type="range" 
                 min="0" 
                 [max]="precioMaximoDatos()" 
                 [(ngModel)]="limitePrecio" 
                 class="range-slider">
          <div class="slider-labels">
            <span>0 €</span>
            <span>{{ precioMaximoDatos() }} €</span>
          </div>
        </div>

        <div class="filter-group">
          <div class="slider-header">
            <label>Stock Mínimo</label>
            <span class="slider-value">{{ limiteStockMin }} u.</span>
          </div>
          <input type="range" 
                 min="0" 
                 [max]="stockMaximoDatos()" 
                 [(ngModel)]="limiteStockMin" 
                 class="range-slider">
          <div class="slider-labels">
            <span>0 u.</span>
            <span>{{ stockMaximoDatos() }} u.</span>
          </div>
        </div>
      </div>

      <div class="table-responsive">
        <table class="anbu-table">
          <thead>
            <tr>
              <th (click)="ordenar('id')" class="sortable">
                ID <span class="sort-indicator">{{ obtenerIndicadorOrden('id') }}</span>
              </th>
              <th (click)="ordenar('nombre')" class="sortable">
                Nombre de Suministro <span class="sort-indicator">{{ obtenerIndicadorOrden('nombre') }}</span>
              </th>
              <th (click)="ordenar('categoria')" class="sortable">
                Categoría <span class="sort-indicator">{{ obtenerIndicadorOrden('categoria') }}</span>
              </th>
              <th (click)="ordenar('stock')" class="sortable text-right">
                Stock <span class="sort-indicator">{{ obtenerIndicadorOrden('stock') }}</span>
              </th>
              <th (click)="ordenar('precioUnitario')" class="sortable text-right">
                Precio Unit. <span class="sort-indicator">{{ obtenerIndicadorOrden('precioUnitario') }}</span>
              </th>
              <th (click)="ordenar('rangoRequerido')" class="sortable">
                Rango Req. <span class="sort-indicator">{{ obtenerIndicadorOrden('rangoRequerido') }}</span>
              </th>
              <th (click)="ordenar('ultimaActualizacion')" class="sortable">
                Última Act. <span class="sort-indicator">{{ obtenerIndicadorOrden('ultimaActualizacion') }}</span>
              </th>
              <th class="text-center">Operaciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of suministrosPaginados()" [class.stock-critico]="s.stock < 10">
              <td class="id-col">{{ s.id }}</td>
              <td class="font-bold">
                {{ s.nombre }}
                <span class="critico-badge" *ngIf="s.stock < 10">CRÍTICO</span>
              </td>
              <td>
                <span class="cat-pill" [ngClass]="'pill-' + s.categoria.toLowerCase()">
                  {{ s.categoria }}
                </span>
              </td>
              <td class="text-right font-mono" [class.text-red]="s.stock < 10">
                {{ s.stock }}
              </td>
              <td class="text-right font-mono">{{ s.precioUnitario }} €</td>
              <td>
                <span class="badge" [ngClass]="'badge-' + s.rangoRequerido.toLowerCase()">
                  {{ s.rangoRequerido }}
                </span>
              </td>
              <td class="date-col">{{ s.ultimaActualizacion }}</td>
              <td class="actions-col">
                <button class="action-btn btn-edit" title="Editar" (click)="abrirModalEditar(s)">
                  ✏️
                </button>
                <button class="action-btn btn-delete" title="Eliminar" (click)="eliminarSuministro(s.id)">
                  🗑️
                </button>
              </td>
            </tr>
            <tr *ngIf="suministrosPaginados().length === 0">
              <td colspan="8" class="empty-message">
                ⚠️ Ningún suministro coincide con los parámetros de búsqueda.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="paginator">
        <div class="paginator-info">
          Mostrando {{ indicePrimerElemento() }} - {{ indiceUltimoElemento() }} de {{ suministrosFiltrados().length }} registros
        </div>
        
        <div class="paginator-controls">
          <label>Registros por página:</label>
          <select [(ngModel)]="tamanoPagina" (change)="paginaActual = 1" class="form-control paginator-select">
            <option [value]="5">5</option>
            <option [value]="10">10</option>
            <option [value]="15">15</option>
          </select>

          <div class="paginator-buttons">
            <button [disabled]="paginaActual === 1" (click)="irPagina(paginaActual - 1)" class="page-btn">
              ◀
            </button>
            <span class="page-number">Pág. {{ paginaActual }} de {{ totalPaginas() }}</span>
            <button [disabled]="paginaActual === totalPaginas() || totalPaginas() === 0" (click)="irPagina(paginaActual + 1)" class="page-btn">
              ▶
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="modal-overlay" *ngIf="modalAbierto">
      <div class="modal-card">
        <div class="modal-header">
          <h4>{{ tituloModal }}</h4>
          <button class="close-btn" (click)="cerrarModal()">×</button>
        </div>
        
        <form (ngSubmit)="guardarSuministro()" #formularioSuministro="ngForm" class="modal-body">
          <div class="form-grid">
            
            <div class="form-field">
              <label>ID de Suministro</label>
              <input type="text" 
                     name="formularioId"
                     [(ngModel)]="formularioId" 
                     [disabled]="modoEdicion"
                     required
                     placeholder="Ej: S008" 
                     class="form-control"
                     #idCampo="ngModel">
              <div class="form-error" *ngIf="idCampo.invalid && (idCampo.dirty || idCampo.touched)">
                El ID es requerido.
              </div>
            </div>

            <div class="form-field">
              <label>Nombre de Recurso</label>
              <input type="text" 
                     name="formularioNombre"
                     [(ngModel)]="formularioNombre" 
                     required
                     placeholder="Ej: Kunai Explosivo" 
                     class="form-control"
                     #nombreCampo="ngModel">
              <div class="form-error" *ngIf="nombreCampo.invalid && (nombreCampo.dirty || nombreCampo.touched)">
                El nombre es requerido.
              </div>
            </div>

            <div class="form-field">
              <label>Categoría</label>
              <select name="formularioCategoria" [(ngModel)]="formularioCategoria" required class="form-control">
                <option value="Armamento">Armamento</option>
                <option value="Médico">Médico</option>
                <option value="Sigilo">Sigilo</option>
                <option value="Herramientas">Herramientas</option>
              </select>
            </div>

            <div class="form-field">
              <label>Rango Requerido</label>
              <select name="formularioRango" [(ngModel)]="formularioRango" required class="form-control">
                <option value="Genin">Genin</option>
                <option value="Chunin">Chunin</option>
                <option value="Jonin">Jonin</option>
                <option value="Anbu">Anbu</option>
              </select>
            </div>

            <div class="form-field">
              <label>Stock Disponible</label>
              <input type="number" 
                     name="formularioStock"
                     [(ngModel)]="formularioStock" 
                     min="0"
                     required
                     class="form-control"
                     #stockCampo="ngModel">
              <div class="form-error" *ngIf="stockCampo.invalid && (stockCampo.dirty || stockCampo.touched)">
                Debe ser un número >= 0.
              </div>
            </div>

            <div class="form-field">
              <label>Precio Unitario (€)</label>
              <input type="number" 
                     name="formularioPrecio"
                     [(ngModel)]="formularioPrecio" 
                     min="1"
                     required
                     class="form-control"
                     #precioCampo="ngModel">
              <div class="form-error" *ngIf="precioCampo.invalid && (precioCampo.dirty || precioCampo.touched)">
                Debe ser un precio >= 1.
              </div>
            </div>

            <div class="form-field full-width">
              <label>Fecha de Auditoría</label>
              <input type="date" 
                     name="formularioFecha"
                     [(ngModel)]="formularioFecha" 
                     required
                     class="form-control">
            </div>

          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="cerrarModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="formularioSuministro.invalid">
              Confirmar Operación
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .anbu-table-container {
      background: #121212;
      border: 1px solid #1f1f1f;
      border-radius: 8px;
      padding: 1.25rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .table-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      border-bottom: 1px solid #1f1f1f;
      padding-bottom: 0.75rem;
    }

    .toolbar-title h3 {
      margin: 0;
      font-size: 1rem;
      color: #eaeaea;
      letter-spacing: 0.5px;
    }

    .toolbar-title p {
      margin: 0.25rem 0 0 0;
      font-size: 0.75rem;
      color: #777777;
    }

    .toolbar-buttons {
      display: flex;
      gap: 0.5rem;
    }

    .btn {
      padding: 0.5rem 1rem;
      border-radius: 4px;
      font-weight: bold;
      font-size: 0.75rem;
      cursor: pointer;
      border: none;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }

    .btn-icon {
      font-size: 1rem;
      line-height: 0.8;
    }

    .btn-primary {
      background-color: #cc0000;
      color: #ffffff;
      box-shadow: 0 0 8px rgba(204, 0, 0, 0.4);
    }

    .btn-primary:hover:not(:disabled) {
      background-color: #ff2222;
      box-shadow: 0 0 12px rgba(255, 34, 34, 0.6);
    }

    .btn-secondary {
      background-color: #1e1e1e;
      border: 1px solid #2d2d2d;
      color: #cccccc;
    }

    .btn-secondary:hover:not(:disabled) {
      background-color: #282828;
      border-color: #444444;
      color: #ffffff;
    }

    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .filters-panel {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      background-color: #161616;
      border: 1px solid #1f1f1f;
      border-radius: 6px;
      padding: 1rem;
    }

    .filter-group {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .filter-group label {
      font-size: 0.75rem;
      color: #999999;
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .form-control {
      background-color: #0c0c0c;
      border: 1px solid #222222;
      border-radius: 4px;
      padding: 0.45rem 0.6rem;
      color: #ffffff;
      font-size: 0.8rem;
      outline: none;
      transition: all 0.2s ease;
    }

    .form-control:focus {
      border-color: #cc0000;
      box-shadow: 0 0 4px rgba(204, 0, 0, 0.3);
    }

    .form-control:disabled {
      background-color: #1a1a1a;
      color: #666666;
      cursor: not-allowed;
      border-color: #222;
    }

    .slider-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .slider-value {
      font-size: 0.75rem;
      color: #cc0000;
      font-weight: bold;
      font-family: monospace;
    }

    .range-slider {
      -webkit-appearance: none;
      width: 100%;
      height: 4px;
      border-radius: 2px;
      background: #2a2a2a;
      outline: none;
      margin: 0.5rem 0;
    }

    .range-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #cc0000;
      cursor: pointer;
      box-shadow: 0 0 6px #cc0000;
      transition: transform 0.1s ease;
    }

    .range-slider::-webkit-slider-thumb:hover {
      transform: scale(1.2);
    }

    .slider-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.65rem;
      color: #555555;
    }

    .table-responsive {
      overflow-x: auto;
      border: 1px solid #1f1f1f;
      border-radius: 6px;
    }

    .anbu-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.8rem;
    }

    .anbu-table th, .anbu-table td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #1f1f1f;
    }

    .anbu-table th {
      background-color: #171717;
      color: #aaaaaa;
      font-weight: 700;
      letter-spacing: 0.5px;
      user-select: none;
    }

    .anbu-table th.sortable {
      cursor: pointer;
    }

    .anbu-table th.sortable:hover {
      background-color: #222222;
      color: #ffffff;
    }

    .sort-indicator {
      display: inline-block;
      width: 10px;
      font-size: 0.7rem;
      color: #cc0000;
      margin-left: 0.25rem;
    }

    .anbu-table tbody tr {
      background-color: #0c0c0c;
      transition: background-color 0.2s ease;
    }

    .anbu-table tbody tr:hover {
      background-color: #141414;
    }

    .anbu-table tbody tr.stock-critico {
      background-color: rgba(42, 10, 10, 0.3);
      border-left: 3px solid #ff3333;
    }

    .anbu-table tbody tr.stock-critico:hover {
      background-color: rgba(42, 10, 10, 0.45);
    }

    .critico-badge {
      background-color: #ff3333;
      color: #ffffff;
      font-size: 0.6rem;
      font-weight: bold;
      padding: 0.1rem 0.35rem;
      border-radius: 3px;
      margin-left: 0.5rem;
      letter-spacing: 0.5px;
      animation: alert-flash 1.5s infinite;
      vertical-align: middle;
      display: inline-block;
    }

    .cat-pill {
      font-size: 0.7rem;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-weight: bold;
      background-color: #222;
      color: #bbb;
    }

    .pill-armamento { background-color: rgba(204, 0, 0, 0.15); color: #ff5555; border: 1px solid rgba(204, 0, 0, 0.3); }
    .pill-médico { background-color: rgba(0, 170, 100, 0.15); color: #00ffaa; border: 1px solid rgba(0, 170, 100, 0.3); }
    .pill-sigilo { background-color: rgba(100, 100, 100, 0.15); color: #cccccc; border: 1px solid rgba(100, 100, 100, 0.3); }
    .pill-herramientas { background-color: rgba(230, 150, 0, 0.15); color: #ffaa00; border: 1px solid rgba(230, 150, 0, 0.3); }

    .badge {
      font-size: 0.7rem;
      font-weight: bold;
      padding: 0.15rem 0.45rem;
      border-radius: 3px;
      display: inline-block;
      text-align: center;
      width: 55px;
    }

    .badge-genin { background-color: #333333; color: #aaaaaa; }
    .badge-chunin { background-color: #0066cc; color: #88ccff; }
    .badge-jonin { background-color: #ff6600; color: #ffcc88; }
    .badge-anbu { background-color: #cc0000; color: #ff8888; border: 1px solid #cc0000; box-shadow: 0 0 5px rgba(204,0,0,0.3); }

    .action-btn {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 0.9rem;
      padding: 0.25rem;
      border-radius: 4px;
      transition: background-color 0.2s ease;
    }

    .action-btn:hover {
      background-color: #222222;
    }

    .btn-delete:hover {
      background-color: rgba(255, 0, 0, 0.15);
    }

    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .font-bold { font-weight: bold; }
    .font-mono { font-family: monospace; }
    .text-red { color: #ff3333 !important; font-weight: bold; }
    .empty-message { text-align: center; color: #666; font-style: italic; padding: 2rem !important; }

    .paginator {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      border-top: 1px solid #1f1f1f;
      padding-top: 0.75rem;
      font-size: 0.75rem;
      color: #888888;
    }

    .paginator-controls {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .paginator-select {
      padding: 0.25rem 0.4rem;
      background-color: #0c0c0c;
    }

    .paginator-buttons {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .page-btn {
      background-color: #1e1e1e;
      border: 1px solid #2d2d2d;
      color: #cccccc;
      padding: 0.25rem 0.5rem;
      cursor: pointer;
      border-radius: 3px;
      transition: all 0.2s ease;
    }

    .page-btn:hover:not(:disabled) {
      background-color: #2c2c2c;
      color: #ffffff;
      border-color: #444;
    }

    .page-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .page-number {
      font-family: monospace;
      color: #ffffff;
    }

    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal-card {
      background: linear-gradient(135deg, #181818 0%, #101010 100%);
      border: 1px solid #cc0000;
      border-radius: 8px;
      width: 100%;
      max-width: 550px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(204, 0, 0, 0.2);
      animation: modal-slide 0.3s ease-out;
      display: flex;
      flex-direction: column;
    }

    .modal-header {
      padding: 1rem 1.25rem;
      border-bottom: 1px solid #1f1f1f;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .modal-header h4 {
      margin: 0;
      color: #ffffff;
      font-size: 1rem;
      letter-spacing: 0.5px;
    }

    .close-btn {
      background: none;
      border: none;
      color: #888888;
      font-size: 1.5rem;
      cursor: pointer;
      line-height: 0.8;
    }

    .close-btn:hover {
      color: #ffffff;
    }

    .modal-body {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .form-field.full-width {
      grid-column: span 2;
    }

    .form-field label {
      font-size: 0.75rem;
      color: #aaaaaa;
      font-weight: 600;
    }

    .form-error {
      color: #ff3333;
      font-size: 0.65rem;
      margin-top: 0.15rem;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      border-top: 1px solid #1f1f1f;
      padding-top: 1rem;
      margin-top: 0.5rem;
    }

    .id-col { font-family: monospace; color: #888; font-weight: bold; width: 60px; }
    .date-col { font-family: monospace; font-size: 0.75rem; width: 90px; color: #777; }
    .actions-col { text-align: center; width: 80px; }

    @keyframes alert-flash {
      0% { opacity: 0.4; }
      50% { opacity: 1; }
      100% { opacity: 0.4; }
    }

    @keyframes modal-slide {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    @media (max-width: 600px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
      .form-field.full-width {
        grid-column: span 1;
      }
    }
  `]
})
export class InventarioTablaComponent implements OnInit {
  private inventarioService = inject(InventarioService);
  private exportService = inject(ExportService);

  protected suministros = this.inventarioService.suministros;

  filtroTexto = '';
  filtroCategoria = 'Todas';
  filtroRango = 'Todos';
  limitePrecio = 1000;
  limiteStockMin = 0;

  paginaActual = 1;
  tamanoPagina = 5;

  columnaOrdenacion: keyof Suministro = 'id';
  ordenAscendente = true;

  modalAbierto = false;
  modoEdicion = false;
  tituloModal = 'Registrar Suministro Militar';

  formularioId = '';
  formularioNombre = '';
  formularioCategoria: 'Armamento' | 'Médico' | 'Sigilo' | 'Herramientas' = 'Armamento';
  formularioStock = 0;
  formularioPrecio = 1;
  formularioRango: 'Genin' | 'Chunin' | 'Jonin' | 'Anbu' = 'Genin';
  formularioFecha = '';

  precioMaximoDatos = computed(() => {
    const lista = this.suministros();
    if (lista.length === 0) return 1000;
    const maximo = Math.max(...lista.map(s => s.precioUnitario));
    return maximo < 500 ? 500 : maximo;
  });

  stockMaximoDatos = computed(() => {
    const lista = this.suministros();
    if (lista.length === 0) return 500;
    const maximo = Math.max(...lista.map(s => s.stock));
    return maximo < 200 ? 200 : maximo;
  });

  ngOnInit() {
    this.limitePrecio = this.precioMaximoDatos();
  }

  suministrosFiltrados = computed(() => {
    let lista = this.suministros();

    if (this.filtroTexto.trim()) {
      const termino = this.filtroTexto.toLowerCase().trim();
      lista = lista.filter(s => 
        s.nombre.toLowerCase().includes(termino) || 
        s.id.toLowerCase().includes(termino)
      );
    }

    if (this.filtroCategoria !== 'Todas') {
      lista = lista.filter(s => s.categoria === this.filtroCategoria);
    }

    if (this.filtroRango !== 'Todos') {
      lista = lista.filter(s => s.rangoRequerido === this.filtroRango);
    }

    lista = lista.filter(s => s.precioUnitario <= this.limitePrecio);

    lista = lista.filter(s => s.stock >= this.limiteStockMin);

    lista = [...lista].sort((a, b) => {
      const valorA = a[this.columnaOrdenacion];
      const valorB = b[this.columnaOrdenacion];

      if (typeof valorA === 'number' && typeof valorB === 'number') {
        return this.ordenAscendente ? valorA - valorB : valorB - valorA;
      }
      
      const strA = String(valorA).toLowerCase();
      const strB = String(valorB).toLowerCase();
      
      return this.ordenAscendente 
        ? strA.localeCompare(strB) 
        : strB.localeCompare(strA);
    });

    return lista;
  });

  suministrosPaginados = computed(() => {
    const lista = this.suministrosFiltrados();
    const indiceInicio = (this.paginaActual - 1) * this.tamanoPagina;
    return lista.slice(indiceInicio, indiceInicio + this.tamanoPagina);
  });

  totalPaginas = computed(() => {
    return Math.ceil(this.suministrosFiltrados().length / this.tamanoPagina);
  });

  indicePrimerElemento = computed(() => {
    if (this.suministrosFiltrados().length === 0) return 0;
    return (this.paginaActual - 1) * this.tamanoPagina + 1;
  });

  indiceUltimoElemento = computed(() => {
    const total = this.suministrosFiltrados().length;
    const finCalculado = this.paginaActual * this.tamanoPagina;
    return finCalculado > total ? total : finCalculado;
  });

  irPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas()) {
      this.paginaActual = pagina;
    }
  }

  ordenar(columna: keyof Suministro) {
    if (this.columnaOrdenacion === columna) {
      this.ordenAscendente = !this.ordenAscendente;
    } else {
      this.columnaOrdenacion = columna;
      this.ordenAscendente = true;
    }
  }

  obtenerIndicadorOrden(columna: keyof Suministro): string {
    if (this.columnaOrdenacion !== columna) return '';
    return this.ordenAscendente ? '▲' : '▼';
  }

  eliminarSuministro(id: string) {
    if (confirm(`¿Está seguro de eliminar el suministro militar con ID: ${id}?`)) {
      this.inventarioService.eliminarSuministro(id);
      if (this.suministrosPaginados().length === 0 && this.paginaActual > 1) {
        this.paginaActual--;
      }
    }
  }

  abrirModalCrear() {
    this.modoEdicion = false;
    this.tituloModal = 'Registrar Suministro Militar';
    
    const activos = this.suministros();
    const identificadores = activos.map(s => parseInt(s.id.substring(1), 10)).filter(id => !isNaN(id));
    const siguienteNumero = identificadores.length > 0 ? Math.max(...identificadores) + 1 : 1;
    const siguienteId = 'S' + String(siguienteNumero).padStart(3, '0');

    this.formularioId = siguienteId;
    this.formularioNombre = '';
    this.formularioCategoria = 'Armamento';
    this.formularioStock = 10;
    this.formularioPrecio = 10;
    this.formularioRango = 'Genin';
    this.formularioFecha = new Date().toISOString().substring(0, 10);

    this.modalAbierto = true;
  }

  abrirModalEditar(s: Suministro) {
    this.modoEdicion = true;
    this.tituloModal = `Editar Suministro [${s.id}]`;

    this.formularioId = s.id;
    this.formularioNombre = s.nombre;
    this.formularioCategoria = s.categoria;
    this.formularioStock = s.stock;
    this.formularioPrecio = s.precioUnitario;
    this.formularioRango = s.rangoRequerido;
    this.formularioFecha = s.ultimaActualizacion;

    this.modalAbierto = true;
  }

  cerrarModal() {
    this.modalAbierto = false;
  }

  guardarSuministro() {
    const suministro: Suministro = {
      id: this.formularioId.trim(),
      nombre: this.formularioNombre.trim(),
      categoria: this.formularioCategoria,
      stock: this.formularioStock,
      precioUnitario: this.formularioPrecio,
      rangoRequerido: this.formularioRango,
      ultimaActualizacion: this.formularioFecha
    };

    if (this.modoEdicion) {
      this.inventarioService.actualizarSuministro(suministro);
    } else {
      const existe = this.suministros().some(s => s.id.toLowerCase() === suministro.id.toLowerCase());
      if (existe) {
        alert(`Error: Ya existe un suministro registrado con el ID: ${suministro.id}. Por favor, verifique.`);
        return;
      }
      this.inventarioService.agregarSuministro(suministro);
    }

    this.cerrarModal();
  }

  exportarExcel() {
    const filtrados = this.suministrosFiltrados();
    this.exportService.exportarAExcel(filtrados);
  }

  exportarPdf() {
    const filtrados = this.suministrosFiltrados();
    this.exportService.exportarAPdf(filtrados);
  }
}
