import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Suministro } from '../models/suministro';

@Injectable({
  providedIn: 'root'
})
export class ExportService {

  exportarAExcel(datos: Suministro[], nombreArchivo = 'Reporte_Inventario_ANBU.xlsx') {
    const datosFormateados = datos.map(s => ({
      'ID de Suministro': s.id,
      'Nombre de Recurso': s.nombre,
      'Categoría': s.categoria,
      'Stock Disponible': s.stock,
      'Precio Unitario (€)': s.precioUnitario,
      'Valor Total (€)': s.stock * s.precioUnitario,
      'Rango Requerido': s.rangoRequerido,
      'Última Actualización': s.ultimaActualizacion
    }));

    const hojaTrabajo = XLSX.utils.json_to_sheet(datosFormateados);
    
    const anchurasMaximas = Object.keys(datosFormateados[0] || {}).map(clave => {
      let maximo = clave.length;
      datosFormateados.forEach(fila => {
        const valor = String((fila as any)[clave] || '');
        if (valor.length > maximo) maximo = valor.length;
      });
      return { wch: maximo + 3 };
    });
    hojaTrabajo['!cols'] = anchurasMaximas;

    const libroTrabajo = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libroTrabajo, hojaTrabajo, 'Inventario ANBU');
    
    XLSX.writeFile(libroTrabajo, nombreArchivo);
  }

  exportarAPdf(datos: Suministro[], nombreArchivo = 'Manifiesto_Suministros_ANBU.pdf') {
    const documento = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4'
    });

    const totalElementos = datos.length;
    const stockTotal = datos.reduce((acumulado, item) => acumulado + item.stock, 0);
    const valorTotal = datos.reduce((acumulado, item) => acumulado + (item.stock * item.precioUnitario), 0);

    documento.setFillColor(15, 15, 15);
    documento.rect(0, 0, 210, 40, 'F');

    documento.setFillColor(204, 0, 0);
    documento.rect(0, 40, 210, 2, 'F');

    documento.setTextColor(255, 255, 255);
    documento.setFont('helvetica', 'bold');
    documento.setFontSize(18);
    documento.text('CENTRAL DE INTELIGENCIA Y SUMINISTROS ANBU', 105, 15, { align: 'center' });

    documento.setFontSize(10);
    documento.setFont('helvetica', 'italic');
    documento.setTextColor(180, 180, 180);
    documento.text('«La precisión en las sombras asegura la victoria en la luz»', 105, 22, { align: 'center' });

    documento.setFont('helvetica', 'normal');
    documento.setFontSize(9);
    documento.setTextColor(220, 220, 220);
    const hoy = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
    documento.text(`Fecha y Hora de Auditoría: ${hoy}  |  Estado: Operativo  |  Confidencialidad: Rango S`, 105, 30, { align: 'center' });

    documento.setTextColor(40, 40, 40);
    documento.setFont('helvetica', 'bold');
    documento.setFontSize(12);
    documento.text('MANIFIESTO DE SUMINISTROS MILITARES', 14, 52);

    documento.setDrawColor(220, 220, 220);
    documento.line(14, 55, 196, 55);

    documento.setFillColor(248, 248, 248);
    documento.setDrawColor(230, 230, 230);
    documento.rect(14, 60, 55, 18, 'FD');
    documento.rect(74, 60, 55, 18, 'FD');
    documento.rect(134, 60, 62, 18, 'FD');

    documento.setFont('helvetica', 'normal');
    documento.setFontSize(8);
    documento.setTextColor(100, 100, 100);
    documento.text('RECURSOS REGISTRADOS', 17, 65);
    documento.text('STOCK TOTAL', 77, 65);
    documento.text('VALOR DE INVENTARIO', 137, 65);

    documento.setFont('helvetica', 'bold');
    documento.setFontSize(12);
    documento.setTextColor(204, 0, 0);
    documento.text(`${totalElementos} Ítems`, 17, 72);
    documento.text(`${stockTotal} Unidades`, 77, 72);
    documento.text(`${valorTotal.toLocaleString('es-ES')} €`, 137, 72);

    const cabeceras = [['ID', 'Nombre de Recurso', 'Categoría', 'Stock', 'Precio', 'Rango Req.', 'U. Actualización']];
    const cuerpo = datos.map(s => [
      s.id,
      s.nombre,
      s.categoria,
      s.stock.toString(),
      `${s.precioUnitario} €`,
      s.rangoRequerido,
      s.ultimaActualizacion
    ]);

    autoTable(documento, {
      startY: 85,
      head: cabeceras,
      body: cuerpo,
      theme: 'striped',
      headStyles: {
        fillColor: [26, 26, 26],
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'left'
      },
      styles: {
        fontSize: 8,
        cellPadding: 3
      },
      alternateRowStyles: {
        fillColor: [248, 248, 248]
      },
      columnStyles: {
        0: { cellWidth: 15 },
        2: { cellWidth: 30 },
        3: { cellWidth: 20 },
        4: { cellWidth: 25 },
        5: { cellWidth: 25 }
      },
      didParseCell: (datosCelda) => {
        if (datosCelda.column.index === 3 && datosCelda.section === 'body') {
          const valorNum = parseInt(datosCelda.cell.text[0] || '0', 10);
          if (valorNum < 10) {
            datosCelda.cell.styles.textColor = [204, 0, 0];
            datosCelda.cell.styles.fontStyle = 'bold';
          }
        }
      }
    });

    const cantidadPaginas = (documento as any).internal.getNumberOfPages();
    for (let i = 1; i <= cantidadPaginas; i++) {
      documento.setPage(i);
      documento.setFontSize(8);
      documento.setFont('helvetica', 'normal');
      documento.setTextColor(150, 150, 150);
      documento.text(`Página ${i} de ${cantidadPaginas}`, 105, 287, { align: 'center' });
      documento.text('DOCUMENTO CONFIDENCIAL ANBU - SÓLO PERSONAL AUTORIZADO', 14, 287);
    }

    documento.save(nombreArchivo);
  }
}
