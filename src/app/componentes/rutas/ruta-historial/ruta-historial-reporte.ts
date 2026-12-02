import { formatDate } from '@angular/common';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Workbook } from 'exceljs';

export interface MovimientoRuta {
  fecmodi: string;
  entidadId: number;
  usumodi: number;
  observacion: string | null;
  cambio: {
    rutaAnterior?: { codigo: string; descripcion: string } | null;
    rutaNueva?: { codigo: string; descripcion: string } | null;
    secuenciaAnterior?: number | null;
    secuenciaNueva?: number | null;
    origen?: string;
  };
}

export interface DatosReporteHistorialRuta {
  empresa: string;
  ruta: string;
  generado: string;
  usuario: string;
  movimientos: MovimientoRuta[];
}

const titulo = 'Historial de cambios de ruta';
const columnas = ['Orden', 'Fecha y hora', 'Cuenta', 'Ruta anterior', 'Ruta nueva', 'Secuencia', 'Usuario del cambio', 'Origen', 'Motivo'];
const color = 'FF173D59';

export function fechaReporteRuta(fecha: Date | string): string {
  return formatDate(fecha, 'dd/MM/yyyy HH:mm:ss', 'en-US', '-0500');
}

function filasReporte(movimientos: MovimientoRuta[]) {
  return movimientos.map((fila, indice) => {
    const cambio = fila.cambio ?? {};
    const ruta = (dato?: { codigo: string; descripcion: string } | null) =>
      [dato?.codigo, dato?.descripcion].filter(Boolean).join(' - ') || 'Sin ruta';

    return [
      indice + 1, fila.fecmodi ? fechaReporteRuta(fila.fecmodi) : '', fila.entidadId,
      ruta(cambio.rutaAnterior), ruta(cambio.rutaNueva),
      `${cambio.secuenciaAnterior ?? '-'} > ${cambio.secuenciaNueva ?? '-'}`,
      fila.usumodi ?? '', cambio.origen === 'RUTAS' ? 'Rutas' : 'Modificar abonado',
      fila.observacion ?? '',
    ];
  });
}

export function crearPdfHistorialRuta(datos: DatosReporteHistorialRuta, logo: string): jsPDF {
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const ruta = doc.splitTextToSize(`Ruta ${datos.ruta}`, 243) as string[];
  const pie = doc.splitTextToSize(`Generado el ${datos.generado} (UTC-05:00) | Usuario ${datos.usuario} | Movimientos ${datos.movimientos.length}`, 269) as string[];
  const altoCabecera = Math.max(38, 31 + (ruta.length + pie.length - 2) * 5);
  autoTable(doc, {
    head: [columnas],
    body: filasReporte(datos.movimientos),
    margin: { top: altoCabecera + 4, left: 14, right: 14, bottom: 14 },
    showHead: 'everyPage',
    styles: { fontSize: 8, overflow: 'linebreak', cellPadding: 2 },
    headStyles: { fillColor: [23, 61, 89] },
    willDrawPage: () => {
      doc.addImage(logo, 'PNG', 14, 8, 20, 20);
      doc.setTextColor(23, 61, 89);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(datos.empresa, 40, 13, { maxWidth: 243 });
      doc.setFontSize(14);
      doc.text(titulo, 40, 20);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(ruta, 40, 26);
      doc.text(pie, 14, altoCabecera - (pie.length - 1) * 5);
      doc.setTextColor(0);
    },
  });
  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    doc.setFontSize(8);
    doc.text(`Página ${pagina} de ${paginas}`, 283, 202, { align: 'right' });
  }
  return doc;
}

export function crearExcelHistorialRuta(datos: DatosReporteHistorialRuta, logo: string): Workbook {
  const libro = new Workbook();
  libro.creator = datos.usuario;
  const hoja = libro.addWorksheet('Historial de ruta');
  [10, 23, 13, 30, 30, 16, 18, 22, 45].forEach((ancho, i) => hoja.getColumn(i + 1).width = ancho);
  const cabecera = [
    datos.empresa, titulo, `Ruta ${datos.ruta}`,
    `Generado el ${datos.generado} (UTC-05:00)`,
    `Usuario ${datos.usuario} | Movimientos ${datos.movimientos.length}`,
  ];
  cabecera.forEach((texto, i) => {
    const fila = i + 1;
    hoja.mergeCells(fila, 2, fila, columnas.length);
    hoja.getCell(fila, 2).value = texto;
    hoja.getCell(fila, 2).font = { color: { argb: color }, bold: fila <= 2, size: fila === 2 ? 15 : 11 };
    hoja.getRow(fila).height = 18;
  });
  const imagen = libro.addImage({ base64: logo, extension: 'png' });
  hoja.addImage(imagen, { tl: { col: 0.04, row: 0.15 }, ext: { width: 62, height: 62 }, editAs: 'oneCell' });

  const filaTitulos = 7;
  hoja.getRow(filaTitulos).values = columnas;
  hoja.getRow(filaTitulos).eachCell(celda => {
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
    celda.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  });
  filasReporte(datos.movimientos).forEach(valores => {
    const fila = hoja.addRow(valores);
    fila.alignment = { vertical: 'top', wrapText: true };
  });
  hoja.views = [{ state: 'frozen', ySplit: filaTitulos }];
  hoja.autoFilter = { from: { row: filaTitulos, column: 1 }, to: { row: filaTitulos, column: columnas.length } };
  return libro;
}

export async function cargarLogoHistorialRuta(): Promise<string> {
  const logo = new Image();
  logo.src = 'assets/img/logo_epmapat.png';
  await logo.decode();
  const lienzo = document.createElement('canvas');
  lienzo.width = 240;
  lienzo.height = 240;
  const contexto = lienzo.getContext('2d');
  if (!contexto) throw new Error('No se pudo preparar el logo institucional.');
  contexto.drawImage(logo, 0, 0, 240, 240);
  return lienzo.toDataURL('image/png');
}
