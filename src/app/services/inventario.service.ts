import { Injectable, signal, computed } from '@angular/core';
import { Suministro, SUMINISTROS_MOCK } from '../models/suministro';

@Injectable({
  providedIn: 'root'
})
export class InventarioService {
  private senalSuministros = signal<Suministro[]>(SUMINISTROS_MOCK);

  public suministros = this.senalSuministros.asReadonly();

  public estadisticas = computed(() => {
    const lista = this.senalSuministros();
    const stockTotal = lista.reduce((acumulado, s) => acumulado + s.stock, 0);
    const valorTotal = lista.reduce((acumulado, s) => acumulado + (s.stock * s.precioUnitario), 0);
    const bajoStock = lista.filter(s => s.stock < 10).length;
    
    const categorias = lista.map(s => s.categoria);
    const categoriaPrincipal = categorias.length > 0 ? this.obtenerMasFrecuente(categorias) : 'Ninguna';

    return {
      stockTotal,
      valorTotal,
      bajoStock,
      categoriaPrincipal
    };
  });

  getSuministros(): Suministro[] {
    return this.senalSuministros();
  }

  agregarSuministro(nuevo: Suministro) {
    this.senalSuministros.update(lista => [...lista, nuevo]);
  }

  actualizarSuministro(actualizado: Suministro) {
    this.senalSuministros.update(lista =>
      lista.map(item => item.id === actualizado.id ? actualizado : item)
    );
  }

  eliminarSuministro(id: string) {
    this.senalSuministros.update(lista =>
      lista.filter(item => item.id !== id)
    );
  }

  private obtenerMasFrecuente(arreglo: string[]): string {
    const conteos = arreglo.reduce((acumulado: Record<string, number>, valor) => {
      acumulado[valor] = (acumulado[valor] || 0) + 1;
      return acumulado;
    }, {});
    return Object.keys(conteos).reduce((a, b) => conteos[a] > conteos[b] ? a : b);
  }
}
