import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { firstValueFrom, Subscription } from 'rxjs';
import { saveAs } from 'file-saver';
import { AutorizaService } from 'src/app/compartida/autoriza.service';
import { RutasGestionService } from 'src/app/servicios/rutas-gestion.service';
import {
  cargarLogoHistorialRuta, crearExcelHistorialRuta, crearPdfHistorialRuta, fechaReporteRuta,
  DatosReporteHistorialRuta, MovimientoRuta,
} from './ruta-historial-reporte';

@Component({
  selector: 'app-ruta-historial',
  templateUrl: './ruta-historial.component.html',
  styleUrls: ['../../../compartida/gestion-cuentas.css'],
})
export class RutaHistorialComponent implements OnChanges, OnDestroy {
  @Input() ruta: number | null = null;
  @Input() cuenta: number | null = null;
  @Input() version = 0;
  @Input() nombreRuta = '';

  pagina = 0;
  tamano = 20;
  totalPaginas = 0;
  total = 0;
  filas: any[] = [];
  cargando = false;
  error = '';
  exportando = false;
  errorReporte = '';
  private consulta?: Subscription;

  constructor(private api: RutasGestionService, private auth: AutorizaService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (!changes['ruta'] && !changes['cuenta'] && !changes['version']) return;
    this.consulta?.unsubscribe();
    this.filas = [];
    this.total = 0;
    this.totalPaginas = 0;
    this.pagina = 0;
    this.errorReporte = '';
    this.listar(0);
  }

  ngOnDestroy() {
    this.consulta?.unsubscribe();
  }

  cambiarTamano(tamano: number) {
    this.tamano = tamano;
    this.listar(0);
  }

  listar(pagina: number) {
    if (!this.ruta && !this.cuenta) return;
    this.consulta?.unsubscribe();
    this.filas = [];
    this.cargando = true;
    this.error = '';
    this.consulta = this.api.historial(this.ruta, this.cuenta, pagina, this.tamano).subscribe({
      next: p => {
        this.filas = p.content;
        this.pagina = p.number;
        this.total = p.totalElements;
        this.totalPaginas = p.totalPages;
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudo cargar el historial de traslados.';
      },
    });
  }

  async descargarReporte(formato: 'pdf' | 'xlsx') {
    const ruta = this.ruta;
    if (ruta == null || this.exportando || !this.total || this.error) return;

    const cuenta = this.cuenta;
    const nombreRuta = this.nombreRuta || String(ruta);
    const fecha = new Date();
    this.errorReporte = '';
    this.exportando = true;

    try {
      const primera = await firstValueFrom(this.api.historial(ruta, cuenta, 0, 100));
      const movimientos: MovimientoRuta[] = [...primera.content];
      for (let pagina = 1; pagina < primera.totalPages; pagina++) {
        const siguiente = await firstValueFrom(this.api.historial(ruta, cuenta, pagina, 100));
        movimientos.push(...siguiente.content);
      }

      const alias = this.auth.alias?.trim();
      const datos: DatosReporteHistorialRuta = {
        empresa: this.auth.getDatosEmpresa()?.empresa?.toString().trim() || 'EPMAPA-T',
        ruta: nombreRuta,
        generado: fechaReporteRuta(fecha),
        usuario: alias ? `${alias} (#${this.auth.idusuario})` : `#${this.auth.idusuario}`,
        movimientos,
      };
      const logo = await cargarLogoHistorialRuta();
      const nombre = `historial-ruta-${ruta}`;
      if (formato === 'pdf') {
        crearPdfHistorialRuta(datos, logo).save(nombre + '.pdf');
      } else {
        const archivo = await crearExcelHistorialRuta(datos, logo).xlsx.writeBuffer();
        saveAs(new Blob([archivo], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }), nombre + '.xlsx');
      }
    } catch {
      this.errorReporte = 'No se pudo generar el reporte del historial. Intente nuevamente.';
    } finally {
      this.exportando = false;
    }
  }
}
