import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventarioService } from '../services/inventario.service';
import { Suministro } from '../models/suministro';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="anbu-dashboard-container">
      <div class="dashboard-header-bar">
        <h2><span class="pulse-dot"></span>TELEMETRÍA TÁCTICA Y CONTROL DE EXISTENCIAS</h2>
        <span class="security-level">ACCESO AUTORIZADO - NIVEL ANBU S</span>
      </div>

      <div class="kpis-grid">
        <div class="kpi-card stock-total">
          <div class="kpi-icon">📦</div>
          <div class="kpi-info">
            <h3>STOCK TOTAL</h3>
            <div class="kpi-value">{{ estadisticas().stockTotal }}</div>
            <div class="kpi-desc">Unidades en depósito</div>
          </div>
        </div>

        <div class="kpi-card valor-total">
          <div class="kpi-icon">€</div>
          <div class="kpi-info">
            <h3>VALORACIÓN MILITAR</h3>
            <div class="kpi-value">{{ estadisticas().valorTotal.toLocaleString('es-ES') }} €</div>
            <div class="kpi-desc">Presupuesto en recursos</div>
          </div>
        </div>

        <div class="kpi-card bajo-stock" [class.alert-critical]="estadisticas().bajoStock > 0">
          <div class="kpi-icon alert-icon">⚠️</div>
          <div class="kpi-info">
            <h3>CRÍTICOS BAJO STOCK</h3>
            <div class="kpi-value">{{ estadisticas().bajoStock }}</div>
            <div class="kpi-desc">Suministros con stock < 10</div>
          </div>
          <div class="glow-alert" *ngIf="estadisticas().bajoStock > 0"></div>
        </div>

        <div class="kpi-card cat-principal">
          <div class="kpi-icon">⚔️</div>
          <div class="kpi-info">
            <h3>DOMINIO ESTRATÉGICO</h3>
            <div class="kpi-value text-ellipsis">{{ estadisticas().categoriaPrincipal }}</div>
            <div class="kpi-desc">Categoría más frecuente</div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-wrapper span-2">
          <div class="chart-header">
            <h4>📈 CAPACIDAD DE STOCK POR RECURSO</h4>
          </div>
          <div class="canvas-container">
            <canvas #lienzoBarras></canvas>
          </div>
        </div>

        <div class="chart-wrapper">
          <div class="chart-header">
            <h4>🛡️ DISTRIBUCIÓN POR CATEGORÍA</h4>
          </div>
          <div class="canvas-container">
            <canvas #lienzoSectores></canvas>
          </div>
        </div>

        <div class="chart-wrapper">
          <div class="chart-header">
            <h4>🎯 EXIGENCIA TÁCTICA POR RANGO</h4>
          </div>
          <div class="canvas-container">
            <canvas #lienzoRadar></canvas>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .anbu-dashboard-container {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .dashboard-header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 0.5rem;
      border-bottom: 2px solid #2a1212;
    }

    .dashboard-header-bar h2 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 700;
      letter-spacing: 1px;
      color: #eaeaea;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      background-color: #cc0000;
      border-radius: 50%;
      display: inline-block;
      box-shadow: 0 0 8px #cc0000;
      animation: pulse 2s infinite;
    }

    .security-level {
      background-color: rgba(204, 0, 0, 0.15);
      border: 1px solid #cc0000;
      color: #cc0000;
      padding: 0.25rem 0.75rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: bold;
      letter-spacing: 1.5px;
    }

    .kpis-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }

    .kpi-card {
      background: linear-gradient(135deg, #181818 0%, #121212 100%);
      border-left: 4px solid #333333;
      border-radius: 8px;
      padding: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
      position: relative;
      overflow: hidden;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border-right: 1px solid #222222;
      border-top: 1px solid #222222;
      border-bottom: 1px solid #161616;
    }

    .kpi-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 6px 18px rgba(204, 0, 0, 0.15);
    }

    .kpi-card.stock-total {
      border-left-color: #cc0000;
    }

    .kpi-card.valor-total {
      border-left-color: #ff5500;
    }

    .kpi-card.bajo-stock {
      border-left-color: #555;
    }

    .kpi-card.bajo-stock.alert-critical {
      border-left-color: #ff3333;
      background: linear-gradient(135deg, #2a1212 0%, #121212 100%);
    }

    .kpi-card.cat-principal {
      border-left-color: #00aa66;
    }

    .kpi-icon {
      font-size: 2.25rem;
      opacity: 0.85;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
    }

    .kpi-info {
      flex: 1;
      min-width: 0;
    }

    .kpi-info h3 {
      margin: 0 0 0.25rem 0;
      font-size: 0.75rem;
      color: #888888;
      letter-spacing: 1px;
      font-weight: 600;
    }

    .kpi-value {
      font-size: 1.5rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0;
      line-height: 1.2;
    }

    .kpi-desc {
      font-size: 0.7rem;
      color: #666666;
      margin-top: 0.25rem;
    }

    .text-ellipsis {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .glow-alert {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      border: 1px solid rgba(255, 51, 51, 0.4);
      border-radius: 8px;
      pointer-events: none;
      animation: pulsate-border 2s infinite;
    }

    .charts-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.25rem;
    }

    .chart-wrapper {
      background: #121212;
      border: 1px solid #1f1f1f;
      border-radius: 8px;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .chart-wrapper.span-2 {
      grid-column: span 2;
    }

    .chart-header {
      border-bottom: 1px solid #1f1f1f;
      padding-bottom: 0.5rem;
    }

    .chart-header h4 {
      margin: 0;
      font-size: 0.85rem;
      font-weight: bold;
      color: #aaaaaa;
      letter-spacing: 1px;
    }

    .canvas-container {
      position: relative;
      width: 100%;
      height: 240px;
    }

    @media (max-width: 900px) {
      .charts-grid {
        grid-template-columns: 1fr;
      }
      .chart-wrapper.span-2 {
        grid-column: span 1;
      }
    }

    @keyframes pulse {
      0% {
        box-shadow: 0 0 0 0 rgba(204, 0, 0, 0.7);
      }
      70% {
        box-shadow: 0 0 0 8px rgba(204, 0, 0, 0);
      }
      100% {
        box-shadow: 0 0 0 0 rgba(204, 0, 0, 0);
      }
    }

    @keyframes pulsate-border {
      0% {
        opacity: 0.3;
      }
      50% {
        opacity: 1;
      }
      100% {
        opacity: 0.3;
      }
    }
  `]
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
  private inventarioService = inject(InventarioService);

  protected estadisticas = this.inventarioService.estadisticas;

  @ViewChild('lienzoBarras') private lienzoBarras!: ElementRef<HTMLCanvasElement>;
  @ViewChild('lienzoSectores') private lienzoSectores!: ElementRef<HTMLCanvasElement>;
  @ViewChild('lienzoRadar') private lienzoRadar!: ElementRef<HTMLCanvasElement>;

  private graficoBarras?: Chart;
  private graficoSectores?: Chart;
  private graficoRadar?: Chart;

  private vistaInicializada = false;

  constructor() {
    effect(() => {
      const listaSuministros = this.inventarioService.suministros();
      if (this.vistaInicializada) {
        this.actualizarDatosGraficos(listaSuministros);
      }
    });
  }

  ngAfterViewInit() {
    this.vistaInicializada = true;
    this.inicializarGraficos();
    this.actualizarDatosGraficos(this.inventarioService.getSuministros());
  }

  ngOnDestroy() {
    this.graficoBarras?.destroy();
    this.graficoSectores?.destroy();
    this.graficoRadar?.destroy();
  }

  private inicializarGraficos() {
    const opcionesComunes = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#aaaaaa',
            font: { family: 'helvetica', size: 10 }
          }
        }
      }
    };

    this.graficoBarras = new Chart(this.lienzoBarras.nativeElement, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{
          label: 'Stock Disponible',
          data: [],
          backgroundColor: 'rgba(204, 0, 0, 0.75)',
          borderColor: '#ff3333',
          borderWidth: 1,
          hoverBackgroundColor: '#cc0000',
          hoverBorderColor: '#ffffff'
        }]
      },
      options: {
        ...opcionesComunes,
        scales: {
          x: {
            grid: { color: '#1f1f1f' },
            ticks: { color: '#999999' }
          },
          y: {
            grid: { color: '#1f1f1f' },
            ticks: { color: '#999999' },
            suggestedMin: 0
          }
        }
      }
    });

    this.graficoSectores = new Chart(this.lienzoSectores.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Armamento', 'Médico', 'Sigilo', 'Herramientas'],
        datasets: [{
          data: [0, 0, 0, 0],
          backgroundColor: [
            'rgba(204, 0, 0, 0.75)',
            'rgba(0, 180, 100, 0.75)',
            'rgba(100, 100, 100, 0.75)',
            'rgba(230, 150, 0, 0.75)'
          ],
          borderColor: '#121212',
          borderWidth: 2,
          hoverOffset: 8
        }]
      },
      options: {
        ...opcionesComunes,
        plugins: {
          ...opcionesComunes.plugins,
          legend: {
            position: 'right',
            labels: { color: '#aaaaaa' }
          }
        }
      }
    });

    this.graficoRadar = new Chart(this.lienzoRadar.nativeElement, {
      type: 'radar',
      data: {
        labels: ['Genin', 'Chunin', 'Jonin', 'Anbu'],
        datasets: [{
          label: 'Suministros Habilitados',
          data: [0, 0, 0, 0],
          backgroundColor: 'rgba(204, 0, 0, 0.25)',
          borderColor: '#cc0000',
          pointBackgroundColor: '#ff3333',
          pointBorderColor: '#ffffff',
          pointHoverBackgroundColor: '#ffffff',
          pointHoverBorderColor: '#cc0000',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          r: {
            grid: { color: '#2a2a2a' },
            angleLines: { color: '#2a2a2a' },
            pointLabels: { color: '#aaaaaa', font: { size: 10 } },
            ticks: {
              color: '#666666',
              backdropColor: 'transparent',
              stepSize: 1
            },
            suggestedMin: 0
          }
        }
      }
    });
  }

  private actualizarDatosGraficos(listaSuministros: Suministro[]) {
    if (!this.graficoBarras || !this.graficoSectores || !this.graficoRadar) return;

    this.graficoBarras.data.labels = listaSuministros.map(s => s.nombre);
    this.graficoBarras.data.datasets[0].data = listaSuministros.map(s => s.stock);
    
    this.graficoBarras.data.datasets[0].backgroundColor = listaSuministros.map(s => 
      s.stock < 10 ? 'rgba(255, 51, 51, 0.8)' : 'rgba(204, 0, 0, 0.65)'
    );
    this.graficoBarras.data.datasets[0].borderColor = listaSuministros.map(s => 
      s.stock < 10 ? '#ff1111' : '#cc0000'
    );
    this.graficoBarras.update();

    const mapaStockCategorias: Record<string, number> = {
      'Armamento': 0,
      'Médico': 0,
      'Sigilo': 0,
      'Herramientas': 0
    };
    listaSuministros.forEach(s => {
      if (mapaStockCategorias[s.categoria] !== undefined) {
        mapaStockCategorias[s.categoria] += s.stock;
      }
    });
    this.graficoSectores.data.datasets[0].data = [
      mapaStockCategorias['Armamento'],
      mapaStockCategorias['Médico'],
      mapaStockCategorias['Sigilo'],
      mapaStockCategorias['Herramientas']
    ];
    this.graficoSectores.update();

    const mapaConteoRangos: Record<string, number> = {
      'Genin': 0,
      'Chunin': 0,
      'Jonin': 0,
      'Anbu': 0
    };
    listaSuministros.forEach(s => {
      if (mapaConteoRangos[s.rangoRequerido] !== undefined) {
        mapaConteoRangos[s.rangoRequerido]++;
      }
    });
    this.graficoRadar.data.datasets[0].data = [
      mapaConteoRangos['Genin'],
      mapaConteoRangos['Chunin'],
      mapaConteoRangos['Jonin'],
      mapaConteoRangos['Anbu']
    ];
    this.graficoRadar.update();
  }
}
