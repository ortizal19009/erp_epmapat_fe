import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom, interval, lastValueFrom, take } from 'rxjs';
import { AutorizaService } from 'src/app/compartida/autoriza.service';
import { ColoresService } from 'src/app/compartida/colores.service';
import { Abonados } from 'src/app/modelos/abonados';
import { Usuarios } from 'src/app/modelos/administracion/usuarios.model';
import { Fecfactura } from 'src/app/modelos/fecfactura.model';
import { AbonadosService } from 'src/app/servicios/abonados.service';
import { DefinirService } from 'src/app/servicios/administracion/definir.service';
import { UsuarioService } from 'src/app/servicios/administracion/usuario.service';
import { FacturaService } from 'src/app/servicios/factura.service';
import { FecFacturaDetallesImpuestosService } from 'src/app/servicios/fec-factura-detalles-impuestos.service';
import { FecFacturaDetallesService } from 'src/app/servicios/fec-factura-detalles.service';
import { FecFacturaPagosService } from 'src/app/servicios/fec-factura-pagos.service';
import { FecfacturaService } from 'src/app/servicios/fecfactura.service';
import { LecturasService } from 'src/app/servicios/lecturas.service';
import { OutboxAttachment, OutboxEmailService } from 'src/app/servicios/outbox-email.service';
import { RubroxfacService } from 'src/app/servicios/rubroxfac.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-fecfactura',
  templateUrl: './fecfactura.component.html',
  styleUrls: ['./fecfactura.component.css'],
})
export class FecfacturaComponent implements OnInit {
  empresa: any;
  formExportar: FormGroup;
  formReenvio: FormGroup;
  swbotones: boolean = false;
  swcalculando: boolean = false;
  recreandoFactura: boolean = false;
  txtcalculando = 'Calculando';
  _facturas: any;
  swexportar: boolean;
  swfacturas: boolean;
  claveacceso: string;
  sumaTotal: number = 0;
  tipocobro: string;
  fec_facturas: any;
  limit: number = 100;
  v_estado = 'A';
  datoBusqueda: any;
  factura: Fecfactura = new Fecfactura();
  _detalles: any;
  _pagos: any;
  impuestos: any = [];
  validacionSriDetalle: any[] = [];
  validacionSriResumen: any[] = [];
  exportPreviewFactura: any = null;
  exportPreviewDetalle: any[] = [];
  exportPreviewResumen: any[] = [];
  exportPreviewLoading = false;
  totalpreciounitario: number = 0;
  totalbaseimponible: number = 0;
  totaliva: number = 0;
  totalgeneraldetalle: number = 0;
  totalpagado: number = 0;
  estado: Boolean = false;
  btnRsend: Boolean = false;
  error: String = '';
  errorTitle = 'Informacion de errores';
  errorAlertClass = 'alert-warning';
  errorIconClass = 'fa-exclamation-triangle';
  xml: String = '';
  txtDetails: boolean = true;
  porcNumber: number = 0;
  conter: number = 0;
  estados = [
    { nombre: 'Inicial', letra: 'I' },
    { nombre: 'Proceso', letra: 'P' },
    { nombre: 'Generado', letra: 'G' },
    { nombre: 'Error al Validar', letra: 'L' },
    { nombre: 'Error al Firmar', letra: 'M' },
    { nombre: 'Devuelta', letra: 'C' },
    { nombre: 'Error al Autorizar', letra: 'U' },
    { nombre: 'Autorizado/Enviado', letra: 'A' },
    { nombre: 'Autorizado/No Enviado', letra: 'O' },
    { nombre: 'Datos incompletos', letra: 'E' },
  ];
  idusuario: number;
  filter: string;
  showExportFilters = false;
  showReenvioPanel = false;
  selectedView: 'facturas' | 'exportar' | 'reenviar' | null = 'facturas';
  facturasReenvio: Fecfactura[] = [];
  reenviandoFacturas = false;
  progresoReenvio = 0;
  showAdvancedFilters = true;
  fecFacturasBase: Fecfactura[] = [];
  fecFacturasFiltradas: Fecfactura[] = [];
  seleccionados = new Set<number>();
  selectedUsuario: Usuarios | null = null;
  queuePreview: Fecfactura[] = [];
  queueSummaryMessage = '';
  usuariosGestion: Usuarios[] = [];
  sugerenciasUsuariosGestion: Usuarios[] = [];
  usuarioGestionTexto = '';
  estadosGestion = this.estados;
  estadosCorreo = ['ENVIADO', 'NO_ENVIADO', 'ERROR_ENVIO', 'REINTENTO'];
  filasActualizadas = new Set<number>();
  reenvioErrores: ReenvioErrorItem[] = [];
  sortColumn: string = 'fechaemision';
  sortDirection: 'asc' | 'desc' = 'desc';
  constructor(
    private router: Router,
    private fb: FormBuilder,
    public authService: AutorizaService,
    private defService: DefinirService,
    private coloresService: ColoresService,
    private facService: FacturaService,
    private fecfacService: FecfacturaService,
    private rxfService: RubroxfacService,
    private fec_facdetalleService: FecFacturaDetallesService,
    private fec_facdetimpService: FecFacturaDetallesImpuestosService,
    private fec_facPagosService: FecFacturaPagosService,
    private aboService: AbonadosService,
    private s_usuario: UsuarioService,
    private s_lecturas: LecturasService,
    private outboxEmailService: OutboxEmailService
  ) {}

  ngOnInit(): void {
    this.datosDefinir();
    sessionStorage.setItem('ventana', '/fecfactura');
    let coloresJSON = sessionStorage.getItem('/fecfactura');
    if (coloresJSON) this.colocaColor(JSON.parse(coloresJSON));
    else this.buscaColor();
    this.idusuario = this.authService.idusuario;
    const fechaActual = new Date();
    this.formExportar = this.fb.group({
      nrofactura: '',
      estab: '',
      ptoemi: '',
      desdeNum: '',
      hastaNum: '',
      desdeFecha: obtenerFechaActualString(fechaActual),
      hastaFecha: obtenerFechaActualString(fechaActual),
      ambiente: '',
    });
    this.formReenvio = this.fb.group({
      desdeFecha: obtenerFechaActualString(fechaActual),
      hastaFecha: obtenerFechaActualString(fechaActual),
    });
    this.formGestion = this.fb.group({
      numeroFactura: '',
      claveAcceso: '',
      estadoSri: '',
      establecimiento: '',
      puntoEmision: '',
      secuencialDesde: '',
      secuencialHasta: '',
      fechaDesde: '',
      fechaHasta: '',
      emailEstado: '',
      swmail: '',
      soloFallidos: false,
      soloSeleccionadas: false,
    });
    // this.getFecFactura();
    this.getByEstado(this.v_estado, this.limit);
    this.validarReenvio();
    this.cargarUsuariosGestion();
  }
  formGestion: FormGroup;

  colocaColor(colores: any) {
    document.documentElement.style.setProperty('--bgcolor1', colores[0]);
    const cabecera = document.querySelector('.cabecera');
    if (cabecera) cabecera.classList.add('nuevoBG1');
    document.documentElement.style.setProperty('--bgcolor2', colores[1]);
    const detalle = document.querySelector('.detalle');
    if (detalle) detalle.classList.add('nuevoBG2');
  }

  async buscaColor() {
    try {
      const datos = await this.coloresService.setcolor(
        this.authService.idusuario,
        'fecfactura'
      );
      const coloresJSON = JSON.stringify(datos);
      sessionStorage.setItem('/fecfactura', coloresJSON);
      this.colocaColor(datos);
    } catch (error) {
      console.error(error);
    }
  }

  async datosDefinirAsync() {
    try {
      const def = await this.defService.getByIddefinirAsync(1);
      this.empresa = def;
    } catch (error) {}
  }
  datosDefinir() {
    this.defService.getByIddefinir(1).subscribe({
      next: (datos) => {
        this.formExportar.patchValue({
          ambiente: datos.tipoambiente.toString(),
        });
      },
      error: (e) => console.error(e),
    });
  }
  regresar() {
    this.router.navigate(['/inicio']);
  }

  toggleExportFilters() {
    this.setView(this.selectedView === 'exportar' ? null : 'exportar');
  }

  toggleReenvioPanel() {
    this.setView(this.selectedView === 'reenviar' ? null : 'reenviar');
  }

  showFacturasExportadas() {
    this.setView('facturas');
  }

  toggleAdvancedFilters() {
    this.showAdvancedFilters = !this.showAdvancedFilters;
  }

  private setView(view: 'facturas' | 'exportar' | 'reenviar' | null) {
    this.selectedView = view;
    this.showExportFilters = view === 'exportar';
    this.showReenvioPanel = view === 'reenviar';
  }

  onUsuarioGestionSelected(usuario: Usuarios | null) {
    this.selectedUsuario = usuario;
    this.usuarioGestionTexto = usuario?.nomusu ?? '';
    this.sugerenciasUsuariosGestion = [];
    this.aplicarFiltrosGestion();
  }

  cargarUsuariosGestion(): void {
    this.s_usuario.getUsuarios().subscribe({
      next: (usuarios: Usuarios[]) => {
        this.usuariosGestion = (usuarios || []).filter((usuario) => usuario?.estado !== false);
      },
      error: (e) => console.error(e),
    });
  }

  onUsuarioGestionInput(value: string): void {
    this.usuarioGestionTexto = value;
    const criterio = this.normalizarTexto(value);

    if (!criterio) {
      this.selectedUsuario = null;
      this.sugerenciasUsuariosGestion = [];
      return;
    }

    this.sugerenciasUsuariosGestion = this.usuariosGestion
      .filter((usuario) =>
        [usuario.nomusu, usuario.alias, usuario.identificausu]
          .filter(Boolean)
          .some((campo) => this.normalizarTexto(campo).includes(criterio))
      )
      .slice(0, 8);
  }

  seleccionarUsuarioGestion(usuario: Usuarios): void {
    this.onUsuarioGestionSelected(usuario);
  }

  limpiarUsuarioGestion(): void {
    this.usuarioGestionTexto = '';
    this.selectedUsuario = null;
    this.sugerenciasUsuariosGestion = [];
    this.aplicarFiltrosGestion();
  }

  buscar() {
    this.conter = 0;
    this.datosDefinirAsync();
    this.swexportar = false;
    this.exportPreviewFactura = null;
    this.exportPreviewDetalle = [];
    this.exportPreviewResumen = [];
    this.formExportar.value;
    if (
      this.formExportar.value.nrofactura != null &&
      this.formExportar.value.nrofactura != ''
    ) {
      let nrofactura = this.formExportar.value.nrofactura;
      this.facService.getByNrofactura(nrofactura).subscribe({
        next: (datos: any) => {
          this._facturas = datos;
          switch (this._facturas.length) {
            case 1:
              this.swexportar = true;
              this.swfacturas = true;
              break;
            case 0:
              //   this.s_abonados.getListaByNombreCliente(this.f_abonado.value.buscarAbonado).subscribe(datos => {
              //     this.abonado = datos;
              //   });
              break;
            default:
              break;
          }
        },
        error: (err) => console.error(err.error),
      });
    } else {
      let d = this.formExportar.value.desdeFecha;
      let h = this.formExportar.value.hastaFecha;
      this.facService.getFechaByCobro(d, h).subscribe({
        next: (datos: any) => {
          this._facturas = datos;
          if (this._facturas.length >= 1) {
            this.swexportar = true;
            this.swfacturas = true;
          }
          /*  datos.forEach((item: any) => {
          }); */
        },
      });
    }
  }

  buscarFacturasReenvio() {
    const desde = this.formReenvio.value.desdeFecha;
    const hasta = this.formReenvio.value.hastaFecha;

    if (!desde || !hasta) {
      this.swal('warning', 'Seleccione el rango de fechas para la busqueda');
      return;
    }

    if (desde > hasta) {
      this.swal('warning', 'La fecha desde no puede ser mayor que la fecha hasta');
      return;
    }

    this.fecfacService.getByFechaEmisionReenvio(desde, hasta).subscribe({
      next: (datos: any) => {
        this.facturasReenvio = (datos || []).filter((item: Fecfactura) =>
          item?.estado === 'A' || item?.estado === 'O'
        );

        if (!this.facturasReenvio.length) {
          this.swal('info', 'No se encontraron facturas con estado A u O en ese rango');
          return;
        }

        this.swal(
          'success',
          `Se encontraron ${this.facturasReenvio.length} facturas listas para reenvio`
        );
      },
      error: (e) => {
        console.error(e);
        this.swal('error', 'No se pudo consultar las facturas para reenvio');
      },
    });
  }

  async reenviarFacturas() {
    if (!this.facturasReenvio.length) {
      this.swal('warning', 'Primero consulte las facturas a reenviar');
      return;
    }

    this.reenviandoFacturas = true;
    this.progresoReenvio = 0;

    let enviados = 0;
    let actualizados = 0;
    let omitidos = 0;

    for (let i = 0; i < this.facturasReenvio.length; i++) {
      const factura = this.facturasReenvio[i];

      try {
        const enviado = await this.reenviarFacturaIndividual(factura);
        if (enviado) {
          enviados++;
          if (factura.estado === 'O') {
            actualizados++;
          }
          this.marcarFacturaComoEnviada(factura.idfactura);
        } else {
          omitidos++;
        }
      } catch (error) {
        omitidos++;
        console.error(`Error reenviando factura ${factura.idfactura}:`, error);
      }

      this.progresoReenvio = Math.round(((i + 1) * 100) / this.facturasReenvio.length);
    }

    this.reenviandoFacturas = false;
    this.swal(
      enviados ? 'success' : 'warning',
      `Reenvio finalizado. Enviadas: ${enviados}, actualizadas O->A: ${actualizados}, omitidas: ${omitidos}`
    );
  }

  private async reenviarFacturaIndividual(factura: Fecfactura): Promise<boolean> {
    const destinatarios = this.parseRecipients(factura?.emailcomprador);
    if (!destinatarios.length) {
      return false;
    }

    factura = await this.asegurarXmlAutorizadoDisponible(factura);
    const pdfBlob = await this.facService.generarPDF_FacElectronica(factura.idfactura);
    const pdfAdjunto = await this.fileToAttachment(
      pdfBlob,
      `factura_${this.getNumeroFacturaDisplay(factura)}.pdf`
    );

    const adjuntos: OutboxAttachment[] = [pdfAdjunto];
    if (factura?.xmlautorizado) {
      adjuntos.push(
        await this.fileToAttachment(
          new Blob([String(factura.xmlautorizado || '')], { type: 'application/xml' }),
          `factura_${this.getNumeroFacturaDisplay(factura)}.xml`
        )
      );
    }

    const asunto = `Factura EPMAPA-T ${this.getNumeroFacturaDisplay(factura)}`;
    const html = this.buildFacturaEmailHtml(factura);

    await firstValueFrom(
      this.outboxEmailService.sendDocumentEmail({
        to: destinatarios,
        subject: asunto,
        html,
        text: this.stripHtml(html),
        correlationId: `FACTURA-REENVIO-${factura.idfactura}-${Date.now()}`,
        attachments: adjuntos,
      })
    );

    if (factura.estado === 'O') {
      await firstValueFrom(
        this.fecfacService.updateSriFields(factura.idfactura, {
          claveacceso: String(factura.claveacceso || ''),
          xmlautorizado: String(factura.xmlautorizado || ''),
          estado: 'A',
        })
      );
    }

    return true;
  }

  async previewFacturaExportacion(factura: any) {
    if (!factura?.idfactura) {
      return;
    }

    this.exportPreviewLoading = true;
    this.exportPreviewFactura = factura;
    this.exportPreviewDetalle = [];
    this.exportPreviewResumen = [];

    try {
      const validacion = await this.construirVistaPreviaTributaria(factura.idfactura);
      this.exportPreviewDetalle = validacion.detalle;
      this.exportPreviewResumen = validacion.resumen;
    } catch (error) {
      console.error(error);
      this.swal('error', 'No se pudo construir la vista previa tributaria de la factura');
      this.exportPreviewFactura = null;
    } finally {
      this.exportPreviewLoading = false;
    }
  }

  private async asegurarXmlAutorizadoDisponible(factura: Fecfactura): Promise<Fecfactura> {
    if (this.esXmlAutorizadoValido(factura?.xmlautorizado)) {
      return factura;
    }

    const actualizada = await firstValueFrom(this.fecfacService.setxml(factura)) as Fecfactura;
    if (actualizada) {
      factura.xmlautorizado = actualizada.xmlautorizado;
      factura.estado = actualizada.estado;
      factura.claveacceso = actualizada.claveacceso;
    }

    if (!this.esXmlAutorizadoValido(factura?.xmlautorizado)) {
      const estado = String(factura?.estado || '').trim().toUpperCase();
      if (estado === 'P' || estado === 'X' || this.esRespuestaPendienteSri(factura?.xmlautorizado)) {
        throw new Error('La factura todavia no tiene XML autorizado disponible en el SRI');
      }
      throw new Error('La factura no tiene un XML autorizado valido para generar el PDF');
    }

    return factura;
  }

  private esXmlAutorizadoValido(valor: any): boolean {
    const texto = String(valor || '').trim();
    return !!texto && texto.startsWith('<');
  }

  private esRespuestaPendienteSri(valor: any): boolean {
    const texto = String(valor || '').trim();
    return texto.startsWith('{') && texto.includes('"estado"') && texto.toUpperCase().includes('PENDIENTE');
  }

  private rubroGeneraIva(rxf: any): boolean {
    const swiva =
      rxf?.idrubro_rubros?.swiva ??
      rxf?.idrubro_rubros?.rubros?.swiva ??
      rxf?.swiva;

    return swiva === true || swiva === 1 || swiva === '1';
  }

  puedeReenviarFactura(factura: Fecfactura): boolean {
    return !this.esRespuestaPendienteSri(factura?.xmlautorizado);
  }

  exportar() {
    this.exportarFacturasValidadas();
  }
  async _exportar(i: number) {
    let j = 0;
    let usuario = await this.s_usuario.getByIdusuarioAsync(
      this._facturas[i].usuariocobro
    );
    let fecfactura = {} as Fec_factura;

    fecfactura.idfactura = this._facturas[i].idfactura;
    this.claveAcceso(i);
    fecfactura.claveacceso = this.claveacceso;
    fecfactura.secuencial = this._facturas[i].nrofactura.slice(8, 18);
    fecfactura.estado = 'I';
    fecfactura.establecimiento = this._facturas[i].nrofactura.slice(0, 3);
    fecfactura.puntoemision = this._facturas[i].nrofactura.slice(4, 7);
    fecfactura.direccionestablecimiento = this.empresa.direccion;
    fecfactura.fechaemision = this._facturas[i].fechacobro;
    fecfactura.tipoidentificacioncomprador =
      this._facturas[i].idcliente.idtpidentifica_tpidentifica.codigo;
    if (
      (this._facturas[i].idmodulo.idmodulo === 3 &&
        this._facturas[i].idabonado > 0) ||
      this._facturas[i].idmodulo.idmodulo === 4
    ) {
      const abonado: Abonados = await this.getAbonado(
        this._facturas[i].idabonado
      );
      const _lectura = await this.getLectura(this._facturas[i].idfactura);
      let fecEmision: Date = new Date(_lectura[0].fechaemision);
      fecfactura.razonsocialcomprador = abonado.idresponsable.nombre;
      fecfactura.identificacioncomprador = abonado.idresponsable.cedula;
      fecfactura.referencia = this._facturas[i].idabonado;
      fecfactura.concepto = `${
        fecEmision.getMonth() + 1
      } del ${fecEmision.getFullYear()} Nro medidor: ${
        _lectura[0].idabonado_abonados.nromedidor
      }`;
    } else {
      fecfactura.razonsocialcomprador = this._facturas[i].idcliente.nombre;
      fecfactura.identificacioncomprador = this._facturas[i].idcliente.cedula;
      fecfactura.concepto = 'OTROS SERVICIOS';
      fecfactura.referencia = 'S/N';
    }
    fecfactura.direccioncomprador = this._facturas[i].idcliente.direccion;
    fecfactura.telefonocomprador = this._facturas[i].idcliente.telefono;
    fecfactura.emailcomprador = this._facturas[i].idcliente.email;
    fecfactura.referencia = this._facturas[i].idabonado;
    fecfactura.recaudador = usuario.nomusu;
    this.tipocobro = this._facturas[i].formapago;
    this.fecfacService.save(fecfactura).subscribe({
      next: async (resp: any) => {
        this.swexportar = false;
        this.formExportar.controls['nrofactura'].setValue('');
        this.swfacturas = false;
        let codImpuesto = 0;
        if (resp.fechacobro <= '2024-03-31') {
          codImpuesto = 2;
        } else {
          codImpuesto = 4;
        }
        /* CONSULTO LOS RUBROS DE LA FACTURA */
        await this.rxfService
          .getRubrosAsync(resp.idfactura)
          .then(async (item: any) => {
            let i = 0;
            this.sumaTotal = 0;
            /* POR CADA RUBRO QUE TIENE LA FACTURA ARMO EL OBJETO DETALLE PARA GUARDARLO */
            await item.forEach(async (rxf: any) => {
              let detalle = {} as Fec_factura_detalles;
              let basImponible: number = 0;
              detalle.idfacturadetalle = rxf.idrubroxfac;
              detalle.idfactura = rxf.idfactura_facturas.idfactura;
              detalle.codigoprincipal = rxf.idrubro_rubros.idrubro;
              detalle.descripcion = rxf.idrubro_rubros.descripcion;
              detalle.cantidad = rxf.cantidad;
              detalle.preciounitario = rxf.valorunitario;
              detalle.descuento = 0;
              basImponible += rxf.cantidad * rxf.valorunitario;
              /* GUARDO EL OBJETO DETALLE */
              this.fec_facdetalleService.saveFacDetalle(detalle).subscribe({
                next: (datos: any) => {
                  let iva = 0;
                  let codigoPorcentaje = codImpuesto;

                  if (this.rubroGeneraIva(rxf)) {
                    if (codImpuesto === 2) {
                      iva = rxf.valorunitario * 0.12;
                    }
                    if (codImpuesto === 4) {
                      iva = rxf.valorunitario * 0.15;
                    }
                  } else {
                    codigoPorcentaje = 0;
                  }
                  this.sumaTotal += rxf.cantidad * rxf.valorunitario + iva;
                  let secuencialImpuestos: String =
                    rxf.idrubroxfac.toString() + i;
                  /* MIENTRAS GUARDO EL DETALLE ARMO EL OBJETO DETALLE IMPUESTO */
                  let detalleImpuesto = {} as Fec_factura_detalles_impuestos;
                  detalleImpuesto.idfacturadetalleimpuestos =
                    +secuencialImpuestos!;
                  detalleImpuesto.idfacturadetalle = rxf.idrubroxfac;
                  detalleImpuesto.codigoimpuesto = '2';
                  detalleImpuesto.codigoporcentaje = codigoPorcentaje.toString();
                  detalleImpuesto.baseimponible = basImponible;
                  /*          this.fec_facdetimpService
                    .saveFacDetalleImpuesto(detalleImpuesto)
                    .subscribe({
                      next: (detimpuesto) => {
                        j++;
                      },
                      error: (e) => console.error(e),
                    }); */
                  i++;
                },
                error: (e) => console.error(e),
              });
            });
            setTimeout(() => {
              this.pagos(resp, this.sumaTotal);
            }, 350);
          });
      },
      error: (err) => {
        console.error('Al guardar en Fec_factura: ', err.error);
      },
    });
  }
  expDesdeAbonados(factura: any) {
    console.log(factura);

    //this._facturas = factura;
    //this._exportar(0);
  }
  async getAbonado(idabonado: number): Promise<any> {
    console.log('tratando de imprimir ');
    const abo = await this.aboService.getById(idabonado).toPromise();
    return abo;
  }
  async getLectura(idfactura: number): Promise<any> {
    const lectura = await this.s_lecturas.getByIdfactura(idfactura).toPromise();
    return lectura;
  }
  claveAcceso(i: number) {
    this.claveacceso = '';
    let fecha = formatearFecha(1, this._facturas[i].feccrea); //1: Sin slash para la Clave de acceso
    let ruc = this.empresa.ruc;
    //let ambiente = this.empresa.tipoambiente.toString(); //1: Pruebas  2: Producción
    let ambiente = this.formExportar.value.ambiente.toString(); //1: Pruebas  2: Producción
    let estab = this._facturas[i].nrofactura.slice(0, 3);
    let ptoemi = this._facturas[i].nrofactura.slice(4, 7);
    let serie = estab + ptoemi;
    let secuencial = this._facturas[i].nrofactura.slice(8, 17);
    let codigonumerico = codigoNumerico(
      this._facturas[i].nrofactura.slice(9, 17)
    );
    let tipoemision = '1'; //1: Normal
    this.claveacceso =
      this.claveacceso +
      fecha +
      '01' +
      ruc +
      ambiente +
      serie +
      secuencial +
      codigonumerico +
      tipoemision;
    let verificador = modulo11(this.claveacceso);
    this.claveacceso = this.claveacceso + verificador; //Dígito Verificador (Módulo 11)
  }
  pagos = (resp: any, sumaTotal: number) => {
    let pagos = {} as Fec_factura_pagos;
    switch (this.tipocobro.toString()) {
      case '1':
        pagos.formapago = '01';
        break;
      case '3':
        pagos.formapago = '01';
        break;
      case '4':
        pagos.formapago = '20';
        break;
      case '5':
        pagos.formapago = '19';
        break;
      case '6':
        pagos.formapago = '01';
        break;
      case '7':
        pagos.formapago = '20';
        break;
    }
    let secuencialPagos: String = resp.idfactura.toString() + 0; //cambiar el 0 por un valor autoincrementable cuando sea mas de una factura
    pagos.idfacturapagos = +secuencialPagos!;
    pagos.idfactura = resp.idfactura;
    pagos.total = sumaTotal;
    pagos.plazo = 0;
    pagos.unidadtiempo = 'dias';
    this.fec_facPagosService.saveFacPago(pagos).subscribe({
      next: (datos) => {},
      error: (e) => console.error(e),
    });
  };
  getFecFactura() {
    this.fecfacService.getLista().subscribe({
      next: (datos: any) => {
        this.fec_facturas = datos;
        this.applyCurrentSort();
      },
      error: (e) => {
        console.error(e);
      },
    });
  }
  changeDato() {
    this.getByEstado(this.v_estado, this.limit);
  }
  getByEstado(estado: String, limit: number) {
    this.fecfacService.getByEstado(estado, limit).subscribe({
      next: (datos: any) => {
        this.fec_facturas = datos;
        this.fecFacturasBase = [...(datos || [])];
        this.aplicarFiltrosGestionLocal(false);
        this.applyCurrentSort();
      },
      error: (e) => console.error(e),
    });
  }
  getByClienteCuenta() {
    this.fecfacService
      .getByNombreCliente(this.datoBusqueda.toLowerCase())
      .subscribe({
        next: (dato: any) => {
          if (dato.length === 0) {
            this.fecfacService.getByCuenta(this.datoBusqueda).subscribe({
              next: (datos: any) => {
                this.fec_facturas = datos;
                this.fecFacturasBase = [...(datos || [])];
                this.aplicarFiltrosGestionLocal(false);
                this.applyCurrentSort();
              },
              error: (e) => console.error(e),
            });
          } else {
            this.fec_facturas = dato;
            this.fecFacturasBase = [...(dato || [])];
            this.aplicarFiltrosGestionLocal(false);
            this.applyCurrentSort();
          }
        },
        error: (e) => console.error(e),
      });
  }

  aplicarFiltrosGestion(resetSeleccion = true): void {
    const filtros = this.formGestion.getRawValue();
    const payload = {
      numeroFactura: filtros.numeroFactura || null,
      claveAcceso: filtros.claveAcceso || null,
      estadoSri: filtros.estadoSri || null,
      establecimiento: filtros.establecimiento || null,
      puntoEmision: filtros.puntoEmision || null,
      secuencialDesde: filtros.secuencialDesde || null,
      secuencialHasta: filtros.secuencialHasta || null,
      fechaDesde: filtros.fechaDesde || null,
      fechaHasta: filtros.fechaHasta || null,
      emailEstado: filtros.emailEstado || null,
      swmail: filtros.swmail === '' ? null : filtros.swmail === 'true',
      soloFallidos: !!filtros.soloFallidos,
      limit: this.limit || 300,
    };
    console.log('Payload de búsqueda:', payload);

    this.fecfacService.buscarGestion(payload).subscribe({
      next: (datos: Fecfactura[]) => {
        this.fecFacturasBase = [...(datos || [])];
        this.fecFacturasFiltradas = [...this.fecFacturasBase];
        this.fec_facturas = [...this.fecFacturasBase];
        this.applyCurrentSort();
        if (resetSeleccion) {
          this.seleccionados.clear();
        }
      },
      error: (e) => {
        console.error(e);
        this.aplicarFiltrosGestionLocal(resetSeleccion);
        if (e?.status === 400 || e?.status === 405) {
          this.swal('warning', 'Se aplico el filtrado local para conservar la logica actual de estados FE');
          return;
        }
        this.swal('error', 'No se pudo consultar la bandeja de comprobantes');
      },
    });
  }

  aplicarFiltrosGestionLocal(resetSeleccion = true): void {
    const filtros = this.formGestion.getRawValue();
    const numeroFactura = this.normalizarTexto(filtros.numeroFactura);
    const claveAcceso = this.normalizarTexto(filtros.claveAcceso);
    const establecimiento = this.normalizarTexto(filtros.establecimiento);
    const puntoEmision = this.normalizarTexto(filtros.puntoEmision);
    const emailEstado = this.normalizarTexto(filtros.emailEstado);
    const swmail = String(filtros.swmail ?? '').trim();
    const estadoSri = String(filtros.estadoSri || '').trim();
    const desde = this.parseFechaLocal(filtros.fechaDesde);
    const hasta = this.parseFechaLocal(filtros.fechaHasta);
    const secDesde = this.parseSecuencial(filtros.secuencialDesde);
    const secHasta = this.parseSecuencial(filtros.secuencialHasta);

    this.fecFacturasFiltradas = (this.fecFacturasBase || []).filter((factura) => {
      const numero = this.getNumeroFacturaDisplay(factura);
      const fecha = this.parseFechaLocal(factura?.fechaemision);
      const secuencial = this.parseSecuencial(factura?.secuencial);
      const estadoCorreoFactura = this.obtenerEstadoCorreo(factura);
      const swMailFactura = factura?.swmail;

      if (numeroFactura && !this.normalizarTexto(numero).includes(numeroFactura)) return false;
      if (claveAcceso && !this.normalizarTexto(factura?.claveacceso).includes(claveAcceso)) return false;
      if (establecimiento && !this.normalizarTexto(factura?.establecimiento).includes(establecimiento)) return false;
      if (puntoEmision && !this.normalizarTexto(`${factura?.establecimiento || ''}-${factura?.puntoemision || ''}`).includes(puntoEmision)) return false;
      if (estadoSri && String(factura?.estado || '').trim().toUpperCase() !== estadoSri) return false;
      if (emailEstado && estadoCorreoFactura !== emailEstado) return false;
      if (swmail !== '' && String(!!swMailFactura) !== swmail) return false;
      if (desde && (!fecha || fecha < desde)) return false;
      if (hasta && (!fecha || fecha > hasta)) return false;
      if (secDesde !== null && (secuencial === null || secuencial < secDesde)) return false;
      if (secHasta !== null && (secuencial === null || secuencial > secHasta)) return false;
      if (filtros.soloFallidos && estadoCorreoFactura !== 'ERROR_ENVIO') return false;
      if (filtros.soloSeleccionadas && !this.seleccionados.has(factura.idfactura)) return false;
      return true;
    });

    this.fec_facturas = [...this.fecFacturasFiltradas];
    this.applyCurrentSort();

    if (resetSeleccion) {
      this.seleccionados.clear();
    }
  }

  limpiarFiltrosGestion(): void {
    this.formGestion.reset({
      numeroFactura: '',
      claveAcceso: '',
      estadoSri: '',
      establecimiento: '',
      puntoEmision: '',
      secuencialDesde: '',
      secuencialHasta: '',
      fechaDesde: '',
      fechaHasta: '',
      emailEstado: '',
      swmail: '',
      soloFallidos: false,
      soloSeleccionadas: false,
    });
    this.selectedUsuario = null;
    this.usuarioGestionTexto = '';
    this.sugerenciasUsuariosGestion = [];
    this.queuePreview = [];
    this.queueSummaryMessage = '';
    this.seleccionados.clear();
    this.aplicarFiltrosGestion(false);
  }

  toggleSeleccionFactura(idfactura: number, checked: boolean): void {
    const factura = (this.fec_facturas || []).find((item: Fecfactura) => item.idfactura === idfactura);
    if (checked && factura && !this.puedeReenviarFactura(factura)) {
      this.swal('warning', 'La factura seleccionada aun no tiene XML autorizado disponible');
      return;
    }
    if (checked) this.seleccionados.add(idfactura);
    else this.seleccionados.delete(idfactura);
  }

  toggleSeleccionTodas(event: any): void {
    const checked = !!event?.target?.checked;
    this.seleccionados.clear();
    if (checked) {
      this.fec_facturas
        .filter((factura: Fecfactura) => this.puedeReenviarFactura(factura))
        .forEach((factura: Fecfactura) => this.seleccionados.add(factura.idfactura));
    }
  }

  estaSeleccionada(idfactura: number): boolean {
    return this.seleccionados.has(idfactura);
  }

  get totalSeleccionadas(): number {
    return this.seleccionados.size;
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applyCurrentSort();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'bi-arrow-down-up';
    }
    return this.sortDirection === 'asc' ? 'bi-sort-up' : 'bi-sort-down';
  }

  private applyCurrentSort(): void {
    if (!Array.isArray(this.fec_facturas) || !this.fec_facturas.length) {
      return;
    }

    const direction = this.sortDirection === 'asc' ? 1 : -1;
    this.fec_facturas = [...this.fec_facturas].sort((a: Fecfactura, b: Fecfactura) => {
      const valorA = this.getSortValue(a, this.sortColumn);
      const valorB = this.getSortValue(b, this.sortColumn);
      return this.compareSortValues(valorA, valorB) * direction;
    });
  }

  private getSortValue(factura: Fecfactura, column: string): any {
    switch (column) {
      case 'idfactura':
        return factura?.idfactura ?? 0;
      case 'referencia':
        return factura?.referencia ?? '';
      case 'cliente':
        return factura?.razonsocialcomprador ?? '';
      case 'fechaemision':
        return this.parseFechaLocal(factura?.fechaemision)?.getTime() ?? 0;
      case 'numeroFactura':
        return this.getNumeroFacturaDisplay(factura);
      case 'estadoSri':
        return this.obtenerEstadoSriGestion(factura);
      case 'estadoEmail':
        return this.obtenerEstadoCorreo(factura);
      default:
        return (factura as any)?.[column] ?? '';
    }
  }

  private compareSortValues(a: any, b: any): number {
    if (typeof a === 'number' && typeof b === 'number') {
      return a - b;
    }

    return String(a ?? '').localeCompare(String(b ?? ''), 'es', {
      numeric: true,
      sensitivity: 'base',
    });
  }

  async reenviarFacturasSeleccionadas(): Promise<void> {
    const seleccionadas: Fecfactura[] = (this.fec_facturas || []).filter((factura: Fecfactura) =>
      this.seleccionados.has(factura.idfactura)
    );

    if (!seleccionadas.length) {
      this.swal('warning', 'Seleccione al menos una factura para reenviar');
      return;
    }

    const confirmacion = await Swal.fire({
      icon: 'question',
      title: 'Confirmar reenvio',
      text: `Se reenviaran ${seleccionadas.length} comprobantes a sus correos registrados. Desea continuar?`,
      showCancelButton: true,
      confirmButtonText: 'Si, reenviar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
    });

    if (!confirmacion.isConfirmed) {
      return;
    }

    this.reenviandoFacturas = true;
    this.progresoReenvio = 0;
    this.reenvioErrores = [];

    let enviados = 0;
    let actualizados = 0;
    let omitidos = 0;

    for (let i = 0; i < seleccionadas.length; i++) {
      const factura = seleccionadas[i];

      try {
        const enviado = await this.reenviarFacturaIndividual(factura);
        if (enviado) {
          enviados++;
          if (factura.estado === 'O') {
            actualizados++;
          }
          this.marcarFacturaComoEnviada(factura.idfactura);
        } else {
          omitidos++;
        }
      } catch (error) {
        omitidos++;
        await this.registrarErrorReenvio(factura, error);
        console.error(`Error reenviando factura ${factura.idfactura}:`, error);
      }

      this.progresoReenvio = Math.round(((i + 1) * 100) / seleccionadas.length);
    }

    this.reenviandoFacturas = false;
    this.queueSummaryMessage =
      `Reenvio manual completado: ${enviados} enviados, ${actualizados} actualizados O->A, ${omitidos} omitidos.`;
    this.swal(
      enviados ? 'success' : 'warning',
      `Reenvio manual finalizado. Enviadas: ${enviados}, actualizadas O->A: ${actualizados}, omitidas: ${omitidos}`
    );
  }

  private marcarFacturaComoEnviada(idfactura: number): void {
    const actualizar = (factura: Fecfactura | undefined | null): void => {
      if (!factura) return;
      if (factura.estado === 'O') {
        factura.estado = 'A';
      }
      factura.swmail = true;
      factura.mail_error = null as any;
      factura.email_estado = 'ENVIADO';
      factura.mail_intentos = (factura.mail_intentos || 0) + 1;
    };

    actualizar(this.facturasReenvio.find((item) => item.idfactura === idfactura));
    actualizar(this.fecFacturasBase.find((item) => item.idfactura === idfactura));
    actualizar(this.fecFacturasFiltradas.find((item) => item.idfactura === idfactura));
    actualizar(this.fec_facturas.find((item: Fecfactura) => item.idfactura === idfactura));

    this.fecFacturasBase = [...this.fecFacturasBase];
    this.fecFacturasFiltradas = [...this.fecFacturasFiltradas];
    this.fec_facturas = [...this.fec_facturas];
    this.facturasReenvio = [...this.facturasReenvio];
    this.marcarFilaActualizada(idfactura);
    this.applyCurrentSort();
  }

  private marcarFilaActualizada(idfactura: number): void {
    this.filasActualizadas.add(idfactura);
    setTimeout(() => {
      this.filasActualizadas.delete(idfactura);
    }, 3000);
  }

  esFilaActualizada(idfactura: number): boolean {
    return this.filasActualizadas.has(idfactura);
  }

  limpiarErroresReenvio(): void {
    this.reenvioErrores = [];
  }

  prepararReenvioLote(): void {
    const base: Fecfactura[] = (this.fec_facturas || []).filter((factura: Fecfactura) =>
      this.seleccionados.has(factura.idfactura)
    );

    if (!base.length) {
      this.swal('warning', 'Seleccione al menos una factura para preparar el lote');
      return;
    }

    this.queuePreview = base.filter((factura: Fecfactura) => this.parseRecipients(factura?.emailcomprador).length > 0);
    const sinCorreo = base.length - this.queuePreview.length;
    this.queueSummaryMessage =
      `Lote preparado: ${this.queuePreview.length} comprobantes listos para cola.` +
      (sinCorreo ? ` ${sinCorreo} quedaron fuera por no tener correo válido.` : '');
    this.swal('info', 'El frontend dejó preparado el lote. El envío masivo debe ejecutarse desde una cola backend.');
  }

  reenviarSeleccionManual(): void {
    this.swal(
      'warning',
      'El reenvío masivo síncrono fue desaconsejado. Usa la preparación de lote y conecta este botón a una cola backend.'
    );
  }

  obtenerEstadoSriGestion(factura: Fecfactura): string {
    const estado = String(factura?.estado || '').trim().toUpperCase();
    const estadoEncontrado = this.estados.find((item) => item.letra === estado);
    return estadoEncontrado ? `${estadoEncontrado.nombre} (${estadoEncontrado.letra})` : estado;
  }

  obtenerEstadoCorreo(factura: Fecfactura): string {
    const estado = String(factura?.email_estado || '').trim().toUpperCase();
    if (estado) {
      return estado;
    }
    if (this.esRespuestaPendienteSri(factura?.xmlautorizado)) return 'PENDIENTE_AUTORIZACION';
    if (factura?.mail_error) return 'ERROR_ENVIO';
    if (factura?.swmail === true) return 'ENVIADO';
    if ((factura?.mail_intentos || 0) > 0) return 'REINTENTO';
    return 'NO_ENVIADO';
  }

  getBadgeCorreoClass(factura: Fecfactura): string {
    const estado = this.obtenerEstadoCorreo(factura);
    if (estado === 'ENVIADO') return 'badge-success';
    if (estado === 'PENDIENTE_AUTORIZACION') return 'badge-info';
    if (estado === 'ERROR_ENVIO') return 'badge-danger';
    if (estado === 'REINTENTO') return 'badge-warning';
    return 'badge-secondary';
  }

  getBadgeSriClass(factura: Fecfactura): string {
    const estado = String(factura?.estado || '').trim().toUpperCase();
    if (estado === 'A' || estado === 'O') return 'badge-success';
    if (estado === 'L' || estado === 'M' || estado === 'U' || estado === 'E') return 'badge-danger';
    if (estado === 'I' || estado === 'P') return 'badge-secondary';
    if (estado === 'G' || estado === 'C') return 'badge-warning';
    return 'badge-light';
  }

  private normalizarTexto(valor: any): string {
    return String(valor || '').trim().toLowerCase();
  }

  private parseSecuencial(valor: any): number | null {
    const limpio = String(valor || '').replace(/\D/g, '');
    return limpio ? Number(limpio) : null;
  }
  sincronizandoPago = false;
  async sincronizarPagoFactura(): Promise<void> {
    const factura = this.factura;
    const confirmacion = await Swal.fire({
      title: 'Sincronizar pago declarado',
      text: `El pago de la factura ${factura.idfactura} cambiara de ${this.totalpagado.toFixed(2)} a ${this.totalgeneraldetalle.toFixed(2)}. No se realizara un cobro ni se enviara al SRI.`,
      icon: 'question', showCancelButton: true, confirmButtonText: 'Sincronizar', cancelButtonText: 'Cancelar',
    });
    if (!confirmacion.isConfirmed) return;
    this.sincronizandoPago = true;
    try {
      await this.fecfacService.sincronizarPago(factura.idfactura);
      if (this.factura.idfactura === factura.idfactura) await this.setFactura(factura);
      this.swal('success', 'Pago declarado sincronizado.');
    } catch (error: any) {
      this.swal('error', error?.error?.message || 'No se pudo sincronizar el pago.');
    } finally { this.sincronizandoPago = false; }
  }

  pagosDetalleCargados = false;
  private cargaDetalleActual = 0;

  get diferenciaPagos(): number {
    return (Math.round(this.totalgeneraldetalle * 100) - Math.round(this.totalpagado * 100)) / 100;
  }

  async setFactura(factura: any) {
    const carga = ++this.cargaDetalleActual;
    this.txtDetails = true;
    this.pagosDetalleCargados = false;
    this.totalpreciounitario = this.totalbaseimponible = this.totaliva = this.totalgeneraldetalle = this.totalpagado = 0;
    this.impuestos = [];
    this._detalles = [];
    this._pagos = [];
    this.validacionSriDetalle = [];
    this.validacionSriResumen = [];
    this.factura = factura;
    try {
      const [detalles, pagos]: any[] = await Promise.all([
        this.fec_facdetalleService.getFecDetalleByIdfactura(factura.idfactura).toPromise(),
        this.fec_facPagosService.getByIdfactura(factura.idfactura).toPromise(),
      ]);
      const impuestos = await Promise.all((detalles || []).map((d: any) =>
        this.fec_facdetimpService.getFecFacDetalleService(d.idfacturadetalle).toPromise()));
      if (carga !== this.cargaDetalleActual) return;
      this._detalles = detalles || [];
      this._pagos = (pagos || []).map((p: any) => ({ ...p, total: Number(p.total || 0) }));
      this.impuestos = impuestos.flat();
      const centavos = (valor: number) => Math.round((valor + Number.EPSILON) * 100);
      this.totalpreciounitario = this._detalles.reduce((s: number, d: any) => s + centavos(Number(d.cantidad || 0) * Number(d.preciounitario || 0)), 0) / 100;
      this.totalbaseimponible = this._detalles.reduce((s: number, d: any) => s + centavos(Number(d.cantidad || 0) * Number(d.preciounitario || 0) - Number(d.descuento || 0)), 0) / 100;
      this.totaliva = this.impuestos.reduce((s: number, i: any) => s + centavos(this.calcularValorIva(i)), 0) / 100;
      this.totalgeneraldetalle = (centavos(this.totalbaseimponible) + centavos(this.totaliva)) / 100;
      this.totalpagado = this._pagos.reduce((s: number, p: any) => s + centavos(p.total), 0) / 100;
      this.construirValidacionSriLocal();
      this.pagosDetalleCargados = true;
    } catch (error) {
      if (carga === this.cargaDetalleActual) this.swal('error', 'No se pudieron cargar todos los detalles y pagos de la factura.');
      console.error(error);
    }
  }
  deleteImpuesto(detalle: any) {
    this.fec_facdetimpService
      .deleteImpuesto(detalle.idfacturadetalleimpuestos)
      .subscribe({
        next: (datos) => {
          this.setFactura(this.factura);
        },
        error: (e) => console.error(e),
      });
  }
  showError() {
    this.error = '';
    this.error = this.factura.errores;
    this.errorTitle = 'Informacion de errores';
    this.errorAlertClass = 'alert-warning';
    this.errorIconClass = 'fa-exclamation-triangle';
    this.txtDetails = false;
  }
  showXml() {
    this.error = '';
    this.error = this.factura.xmlautorizado;
    this.errorTitle = 'XML autorizado';
    this.errorAlertClass = 'alert-success';
    this.errorIconClass = 'fa-file-code';
    this.txtDetails = false;
  }
  async showXmlPrevio() {
    try {
      const xmlString = await firstValueFrom(
        this.fecfacService.getXmlPrevio(this.factura.idfactura)
      );

      this.error = '';
      this.error = String(xmlString || '');
      this.errorTitle = 'XML sin firmar';
      this.errorAlertClass = 'alert-info';
      this.errorIconClass = 'fa-file-alt';
      this.txtDetails = false;
    } catch (error) {
      console.error('Error al visualizar el XML previo:', error);
    }
  }
  validarEstado(estado: any) {
    // Reset por defecto
    this.estado = true;
    this.btnRsend = false;

    switch (estado) {
      // -------------------------------------------
      // Factura AUTORIZADA o PDF-OK → no es error
      // -------------------------------------------
      case 'A':
      case 'O':
        this.estado = false;
        break;

      // -------------------------------------------
      // Factura OBSERVADA (U) → solo permitir reenviar si coincide valores
      // -------------------------------------------
      case 'U':
        this.estado = true;
        this.btnRsend = this.totalgeneraldetalle === this.totalpagado;
        break;

      // -------------------------------------------
      // Factura CANCELADA (C) → mostrar como error
      // -------------------------------------------
      case 'C':
        this.estado = true;
        break;

      // -------------------------------------------
      // Facturas DEVUELTAS o CON ERRORES EN RECEPCIÓN (E, M)
      // Siempre permitir reenviar
      // -------------------------------------------
      case 'E':
      case 'M':
        this.estado = true;
        this.btnRsend = true;
        break;

      // -------------------------------------------
      // Cualquier otro estado desconocido
      // -------------------------------------------
      default:
        this.estado = true;
        break;
    }
    return this.estado;
    /* factura.estado === 'A' || factura.estado === 'O' || factura.estado === 'C' */
  }
  reSend() {
    let fac: any = this.factura;
    fac.errores = '';
    fac.estado = 'I';
    this.fecfacService.save(fac).subscribe({
      next: (datos: any) => {},
      error: (e) => console.error(e),
    });
  }
  puedeRecrearFactura(factura: any): boolean {
    const estado = String(factura?.estado || '').trim().toUpperCase();
    return !['A', 'O', 'X', 'P'].includes(estado)
      && !String(factura?.xmlautorizado || '').trim()
      && !factura?.fechaAutorizacion;
  }

  async reCreateFactura(idfactura: number) {
    if (!idfactura || this.recreandoFactura || this.idusuario !== 1) return;
    if (!this.puedeRecrearFactura(this.factura)) {
      this.swal('error', 'La factura está autorizada o en proceso. Consulte su estado o recupere el XML autorizado.');
      return;
    }
    if (!confirm('¿Desea reconstruir esta factura electrónica conservando la cabecera y su historial?')) return;
    try {
      this.recreandoFactura = true;
      const validacion = await this.construirVistaPreviaTributaria(idfactura);
      this.validacionSriDetalle = validacion.detalle;
      this.validacionSriResumen = validacion.resumen;
      if (this.tieneInconsistenciasSri(validacion.detalle) || this.tieneInconsistenciasSri(validacion.resumen)) {
        this.swal('error', 'La factura tiene inconsistencias entre tarifa IVA y código porcentaje. Corrija antes de recrear.');
        return;
      }
      const respuesta: any = await lastValueFrom(this.fecfacService.recrearFacturaElectronica(idfactura));
      if (!respuesta?.factura || Number(respuesta.factura.idfactura) !== Number(idfactura)) {
        throw new Error('El servidor no devolvió la factura reconstruida. Actualice el listado para verificar el resultado antes de reintentar.');
      }
      const actualizada = respuesta.factura;
      for (const lista of [this._facturas, this.fec_facturas]) {
        if (Array.isArray(lista)) {
          const index = lista.findIndex((f: any) => Number(f.idfactura) === Number(idfactura));
          if (index >= 0) lista[index] = { ...lista[index], ...actualizada };
        }
      }
      if (Number(this.factura?.idfactura) === Number(idfactura)) await this.setFactura(actualizada);
      this.validacionSriDetalle = respuesta.validacionSri?.detalle || [];
      this.validacionSriResumen = respuesta.validacionSri?.resumen || [];
      this.swal('success', 'Factura electrónica recreada correctamente.');
    } catch (error) {
      let mensaje = error instanceof Error ? error.message : 'No se pudo recrear la factura electrónica.';
      if (error instanceof HttpErrorResponse) {
        mensaje = error.status === 0
          ? 'No se pudo conectar con el servidor. Verifique el estado de la factura antes de reintentar.'
          : this.obtenerResumenErrorHttp(error, await this.normalizarErrorHttp(error.error));
      }
      this.swal('error', mensaje);
    } finally {
      this.recreandoFactura = false;
    }
  }

  getTarifaPorCodigoPorcentaje(codigoPorcentaje: any): number {
    switch (String(codigoPorcentaje || '').trim()) {
      case '2':
        return 12;
      case '3':
        return 14;
      case '4':
        return 15;
      case '5':
        return 5;
      default:
        return 0;
    }
  }

  calcularValorIva(impuesto: any): number {
    if (String(impuesto?.codigoimpuesto || '2') !== '2') return 0;
    const baseImponible = Number(impuesto?.baseimponible || 0);
    const tarifa = this.getTarifaPorCodigoPorcentaje(impuesto?.codigoporcentaje);
    return Math.round(baseImponible * (tarifa / 100) * 100) / 100;
  }

  getEtiquetaCodigoPorcentaje(codigoPorcentaje: any): string {
    switch (String(codigoPorcentaje || '').trim()) {
      case '0':
        return 'IVA 0%';
      case '2':
        return 'IVA 12%';
      case '3':
        return 'IVA 14%';
      case '4':
        return 'IVA 15%';
      case '5':
        return 'IVA 5%';
      default:
        return `Código ${codigoPorcentaje || '-'}`;
    }
  }

  isCodigoPorcentajeEsperado(codigoPorcentaje: any, tarifa: any): boolean {
    return String(codigoPorcentaje || '').trim() === this.getCodigoPorcentajePorTarifa(Number(tarifa || 0));
  }

  tieneInconsistenciasSri(items: any[]): boolean {
    return (items || []).some((item: any) =>
      Number(item?.tarifa || 0) > 0 && !this.isCodigoPorcentajeEsperado(item?.codigoPorcentaje, item?.tarifa)
    );
  }

  private normalizarPorcentajeIva(valor: any): number {
    const numero = Number(valor || 0);
    if (!Number.isFinite(numero) || numero <= 0) {
      return 0;
    }
    return numero <= 1 ? Math.round(numero * 10000) / 100 : Math.round(numero * 100) / 100;
  }

  private getCodigoPorcentajePorTarifa(tarifa: number): string {
    switch (Math.round(Number(tarifa || 0))) {
      case 12:
        return '2';
      case 14:
        return '3';
      case 15:
        return '4';
      case 5:
        return '5';
      default:
        return '0';
    }
  }

  private async exportarFacturasValidadas(): Promise<void> {
    if (!Array.isArray(this._facturas) || !this._facturas.length) {
      this.swal('warning', 'No hay facturas para exportar');
      return;
    }

    for (const factura of this._facturas) {
      const validacion = await this.construirVistaPreviaTributaria(factura.idfactura);
      if (this.tieneInconsistenciasSri(validacion.detalle) || this.tieneInconsistenciasSri(validacion.resumen)) {
        this.exportPreviewFactura = factura;
        this.exportPreviewDetalle = validacion.detalle;
        this.exportPreviewResumen = validacion.resumen;
        this.swal('error', `Se bloqueo la exportacion. La factura ${factura.nrofactura} tiene inconsistencias tributarias.`);
        return;
      }
    }

    const numbers = interval(1000);
    const takeFourNumbers = numbers.pipe(take(this._facturas.length));
    takeFourNumbers.subscribe((x) => {
      this.fecfacService
        .expDesdeAbonados(this._facturas[x])
        .then(() => {
          console.log('exportado', this._facturas[x].nrofactura);
        });
      this.porcNumber = x;
      if (this._facturas.length - 1 === x) {
        this.swfacturas = false;
        this.swexportar = false;
      }
      this.conter = (x * 100) / this._facturas.length;
    });
  }

  private async construirVistaPreviaTributaria(idfactura: number): Promise<{ detalle: any[]; resumen: any[] }> {
    if (!this.empresa) {
      await this.datosDefinirAsync();
    }

    const rubros = await this.rxfService.getDetalleByIdfacturaAsync(idfactura);
    const porcentajeIva = this.normalizarPorcentajeIva(this.empresa?.porciva);
    const codigoPorcentajeIva = this.getCodigoPorcentajePorTarifa(porcentajeIva);
    const resumen = new Map<string, any>();

    const detalle = (rubros || [])
      .filter((rubro: any) => (Number(rubro?.cantidad || 0) > 0) || Number(rubro?.valorunitario || 0) !== 0)
      .map((rubro: any) => {
        const codigo = '2';
        const aplicaIva = this.rubroGeneraIva(rubro);
        const codigoPorcentaje = aplicaIva ? codigoPorcentajeIva : '0';
        const tarifa = aplicaIva ? porcentajeIva : 0;
        const cantidad = Number(rubro?.cantidad || 1);
        const valorUnitario = Number(rubro?.valorunitario || 0);
        const baseImponible = Math.round(cantidad * valorUnitario * 100) / 100;
        const valor = Math.round(baseImponible * (tarifa / 100) * 100) / 100;
        const key = `${codigo}|${codigoPorcentaje}`;

        if (!resumen.has(key)) {
          resumen.set(key, {
            codigo,
            codigoPorcentaje,
            etiqueta: this.getEtiquetaCodigoPorcentaje(codigoPorcentaje),
            tarifa,
            baseImponible: 0,
            valor: 0,
          });
        }

        const acumulado = resumen.get(key);
        acumulado.baseImponible += baseImponible;
        acumulado.valor += valor;

        return {
          idfacturadetalle: rubro?.idrubroxfac ?? rubro?.idrubro_rubros?.idrubro ?? '-',
          descripcion: rubro?.idrubro_rubros?.descripcion || rubro?.descripcion || 'Rubro',
          codigo,
          codigoPorcentaje,
          etiqueta: this.getEtiquetaCodigoPorcentaje(codigoPorcentaje),
          tarifa,
          baseImponible,
          valor,
        };
      });

    return {
      detalle,
      resumen: Array.from(resumen.values()).map((item: any) => ({
        ...item,
        baseImponible: Math.round(item.baseImponible * 100) / 100,
        valor: Math.round(item.valor * 100) / 100,
      })),
    };
  }

  private construirValidacionSriLocal(): void {
    const resumen = new Map<string, any>();
    this.validacionSriDetalle = (this.impuestos || []).map((imp: any) => {
      const codigo = imp?.codigoimpuesto || '2';
      const codigoPorcentaje = `${imp?.codigoporcentaje || '0'}`;
      const tarifa = this.getTarifaPorCodigoPorcentaje(codigoPorcentaje);
      const baseImponible = Number(imp?.baseimponible || 0);
      const valor = this.calcularValorIva(imp);
      const key = `${codigo}|${codigoPorcentaje}`;

      if (!resumen.has(key)) {
        resumen.set(key, {
          codigo,
          codigoPorcentaje,
          tarifa,
          etiqueta: this.getEtiquetaCodigoPorcentaje(codigoPorcentaje),
          baseImponible: 0,
          valor: 0,
        });
      }

      const acumulado = resumen.get(key);
      acumulado.baseImponible += baseImponible;
      acumulado.valor += valor;

      return {
        idfacturadetalle: imp?.idfacturadetalle,
        codigo,
        codigoPorcentaje,
        tarifa,
        etiqueta: this.getEtiquetaCodigoPorcentaje(codigoPorcentaje),
        baseImponible,
        valor,
      };
    });

    this.validacionSriResumen = Array.from(resumen.values()).map((item: any) => ({
      ...item,
      baseImponible: Math.round(item.baseImponible * 100) / 100,
      valor: Math.round(item.valor * 100) / 100,
    }));
  }
  async actualizarXmlAutorizado(fecfactura: Fecfactura): Promise<void> {
    const idfactura = Number(fecfactura?.idfactura);
    if (!Number.isFinite(idfactura) || idfactura <= 0) {
      this.swal('warning', 'No se encontró una factura electrónica válida.');
      return;
    }

    try {
      const actualizada = await firstValueFrom(this.fecfacService.recuperarXmlAutorizado(idfactura));
      this.aplicarActualizacionXmlAutorizado(fecfactura, actualizada);

      if (this.esXmlAutorizadoValido(actualizada?.xmlautorizado)) {
        this.swal('success', 'XML autorizado recuperado y estado actualizado correctamente.');
      } else {
        this.swal('info', 'La factura fue actualizada, pero el SRI todavía no entrega el XML autorizado.');
      }
    } catch (error) {
      console.error('No se pudo actualizar el XML autorizado:', error);
      this.swal('error', 'No se pudo consultar o actualizar el XML autorizado.');
    }
  }

  private aplicarActualizacionXmlAutorizado(destino: Fecfactura, origen: Fecfactura): void {
    if (!origen) return;

    const actualizar = (factura: Fecfactura | undefined | null): void => {
      if (!factura || Number(factura.idfactura) !== Number(origen.idfactura)) return;
      factura.xmlautorizado = origen.xmlautorizado;
      factura.estado = origen.estado;
      factura.errores = origen.errores;
      factura.claveacceso = origen.claveacceso;
      (factura as any).fechaautorizacion = (origen as any).fechaautorizacion;
      (factura as any).fechaultimo_intento = (origen as any).fechaultimo_intento;
      (factura as any).intentosautorizacion = (origen as any).intentosautorizacion;
    };

    actualizar(destino);
    actualizar(this.factura);
    this.fecFacturasBase.forEach(actualizar);
    this.fecFacturasFiltradas.forEach(actualizar);
    (this.fec_facturas || []).forEach(actualizar);
    this.fecFacturasBase = [...this.fecFacturasBase];
    this.fecFacturasFiltradas = [...this.fecFacturasFiltradas];
    this.fec_facturas = [...(this.fec_facturas || [])];
    this.marcarFilaActualizada(origen.idfactura);
  }
  async getFacturaPDF(idfactura: number) {
    try {
      // Espera la respuesta del backend (asegúrate de usar { responseType: 'blob' } en el servicio)
      const pdfBlob = await this.facService.generarPDF_FacElectronica(
        idfactura
      );

      // Crear una URL temporal del blob
      const fileURL = URL.createObjectURL(pdfBlob);

      // Crear un enlace invisible para forzar descarga
      const a = document.createElement('a');
      a.href = fileURL;
      a.download = `factura_${idfactura}.pdf`; // nombre del archivo
      document.body.appendChild(a);
      a.click();

      // Liberar recursos
      document.body.removeChild(a);
      URL.revokeObjectURL(fileURL);
    } catch (err) {
      console.error('Error al descargar la factura PDF:', err);
    }
  }
  downloadXml(factura: any) {
    const xmlString = factura.xmlautorizado;

    if (!xmlString || xmlString.trim() === '') {
      console.error('XML vacío');
      return;
    }

    // Crear un Blob con el XML
    const blob = new Blob([xmlString], { type: 'application/xml' });

    // Crear URL temporal
    const url = window.URL.createObjectURL(blob);

    // Crear link de descarga
    const a = document.createElement('a');
    a.href = url;

    // Nombre del archivo (puedes personalizarlo)
    a.download = `factura_${factura.idfactura}.xml`;

    // Disparar la descarga
    a.click();

    // Liberar memoria
    window.URL.revokeObjectURL(url);
  }

  async downloadXmlPrevio(factura: any) {
    try {
      const xmlString = await firstValueFrom(
        this.fecfacService.getXmlPrevio(factura.idfactura)
      );

      if (!xmlString || xmlString.trim() === '') {
        console.error('XML previo vacio');
        return;
      }

      const blob = new Blob([xmlString], { type: 'application/xml' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `factura_previa_${factura.idfactura}.xml`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error al descargar el XML previo:', error);
    }
  }

  validarReenvio() {
    if (!this.factura?.fechaemision) {
      this.btnRsend = false;
      return;
    }

    const fechaEmision = new Date(this.factura.fechaemision);
    const hoy = new Date();
    const diffTime = Math.abs(hoy.getTime() - fechaEmision.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Solo permitir reenviar si la fecha es válida y no han pasado más de 90 días
    this.btnRsend = diffDays <= 90;
  }

  getFechaColor(): string {
    if (!this.factura?.fechaemision) return 'text-dark';

    const fechaEmision = this.parseFechaLocal(this.factura.fechaemision);
    if (!fechaEmision) return 'text-dark';
    const hoy = new Date();

    // días de diferencia
    const diffTime = Math.abs(hoy.getTime() - fechaEmision.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Si está AUTORIZADO → verde
    if (this.factura.estado === 'AUTORIZADO') {
      return 'text-success';
    }

    // Si hay error y la fecha supera 90 días → rojo
    if (this.validarEstado(this.factura.estado) && diffDays > 90) {
      return 'text-danger';
    }

    // Por defecto negra
    return 'text-dark';
  }

  formatFechaEmision(fecha: any): string {
    const fechaLocal = this.parseFechaLocal(fecha);
    return fechaLocal ? obtenerFechaActualString(fechaLocal) : '';
  }

  private parseFechaLocal(value: any): Date | null {
    if (!value) return null;
    if (value instanceof Date) {
      return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0, 0);
    }

    const texto = String(value).trim();
    const match = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3]);
      return new Date(year, month, day, 12, 0, 0, 0);
    }

    const parsed = new Date(texto);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
  }

  swal(icon: any, mensaje: any) {
    Swal.fire({
      toast: true,
      icon: icon,
      title: mensaje,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
    });
  }

  private parseRecipients(value: any): string[] {
    return String(value || '')
      .split(/[;,]/)
      .map((item) => item.trim())
      .filter((item) => !!item);
  }

  private async fileToAttachment(file: Blob, fileName: string): Promise<OutboxAttachment> {
    const base64 = await this.blobToBase64(file);
    return {
      name: fileName,
      contentType: file.type || 'application/octet-stream',
      base64,
    };
  }

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIndex = result.indexOf(',');
        resolve(commaIndex >= 0 ? result.substring(commaIndex + 1) : result);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  private stripHtml(value: string): string {
    return String(value || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async registrarErrorReenvio(factura: Fecfactura, error: unknown): Promise<void> {
    const detalle = await this.extraerDetalleErrorReenvio(error);
    this.reenvioErrores = [
      ...this.reenvioErrores,
      {
        idfactura: factura.idfactura,
        numeroFactura: this.getNumeroFacturaDisplay(factura),
        cliente: String(factura?.razonsocialcomprador || ''),
        estadoHttp: detalle.estadoHttp,
        resumen: detalle.resumen,
        detalle: detalle.detalle,
      },
    ];
  }

  private async extraerDetalleErrorReenvio(error: unknown): Promise<ReenvioErrorDetalle> {
    if (error instanceof HttpErrorResponse) {
      const cuerpo = await this.normalizarErrorHttp(error.error);
      return {
        estadoHttp: error.status || null,
        resumen: this.obtenerResumenErrorHttp(error, cuerpo),
        detalle: this.obtenerDetalleErrorHttp(error, cuerpo),
      };
    }

    if (error instanceof Error) {
      return {
        estadoHttp: null,
        resumen: 'Error inesperado en el reenvio',
        detalle: error.message || 'No se recibieron mas detalles.',
      };
    }

    return {
      estadoHttp: null,
      resumen: 'Error inesperado en el reenvio',
      detalle: String(error || 'No se recibieron mas detalles.'),
    };
  }

  private async normalizarErrorHttp(error: any): Promise<any> {
    if (error instanceof Blob) {
      const texto = await error.text();
      return this.tryParseJson(texto);
    }

    if (typeof error === 'string') {
      return this.tryParseJson(error);
    }

    return error;
  }

  private tryParseJson(value: string): any {
    const texto = String(value || '').trim();
    if (!texto) {
      return '';
    }

    try {
      return JSON.parse(texto);
    } catch {
      return texto;
    }
  }

  private obtenerResumenErrorHttp(error: HttpErrorResponse, cuerpo: any): string {
    if (typeof cuerpo === 'object' && cuerpo !== null) {
      const resumen = cuerpo.message || cuerpo.error || cuerpo.title || cuerpo.detail;
      if (resumen) {
        return String(resumen);
      }
    }

    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo.trim().slice(0, 180);
    }

    return `Error HTTP ${error.status || ''}`.trim();
  }

  private obtenerDetalleErrorHttp(error: HttpErrorResponse, cuerpo: any): string {
    if (typeof cuerpo === 'object' && cuerpo !== null) {
      const partes: string[] = [];

      if (cuerpo.message) partes.push(`Mensaje: ${cuerpo.message}`);
      if (cuerpo.error && cuerpo.error !== cuerpo.message) partes.push(`Error: ${cuerpo.error}`);
      if (cuerpo.detail && cuerpo.detail !== cuerpo.message) partes.push(`Detalle: ${cuerpo.detail}`);

      const erroresLista = Array.isArray(cuerpo.errors)
        ? cuerpo.errors
        : Array.isArray(cuerpo.violations)
          ? cuerpo.violations
          : null;

      if (erroresLista?.length) {
        const textos = erroresLista
          .map((item: any) => {
            if (!item) return '';
            if (typeof item === 'string') return item;
            return item.message || item.defaultMessage || item.error || JSON.stringify(item);
          })
          .filter((item: string) => !!item);

        if (textos.length) {
          partes.push(`Validaciones: ${textos.join(' | ')}`);
        }
      }

      if (partes.length) {
        return partes.join(' | ');
      }

      return JSON.stringify(cuerpo);
    }

    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo.trim();
    }

    return error.message || 'No se recibieron detalles del servidor.';
  }

  private getNumeroFacturaDisplay(factura: any): string {
    return `${factura?.establecimiento || ''}-${factura?.puntoemision || ''}-${factura?.secuencial || factura?.idfactura || ''}`;
  }

  private buildFacturaEmailHtml(factura: Fecfactura): string {
    const cliente = factura?.razonsocialcomprador || 'cliente';
    const nroFactura = this.getNumeroFacturaDisplay(factura);
    const cuenta = factura?.referencia || 'S/N';
    const anio = new Date().getFullYear();

    return `<div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px; border-radius: 8px; background: #f9f9f9;">
      <div style="text-align: center; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 2px solid #0b5394;">
        <img src="https://epmapatulcan.gob.ec/wp/wp-content/uploads/2021/05/LOGO-HORIZONTAL.png" alt="EPMAPA-T" style="max-width: 200px;" />
      </div>
      <h2 style="color: #0b5394; text-align: center; margin-bottom: 10px;">Factura Electronica Autorizada</h2>
      <p style="text-align: center; color: #666; font-size: 14px; margin-bottom: 25px;">Comprobante electronico generado automaticamente</p>
      <div style="background: #e8f4ff; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
        <p style="margin: 0;">Estimado/a <strong>${cliente}</strong>,</p>
      </div>
      <p>Le informamos que su comprobante electronico ha sido autorizado por el Servicio de Rentas Internas (SRI) y se encuentra disponible para su descarga.</p>
      <div style="background: #ffffff; border: 1px solid #d8e4f0; border-radius: 5px; padding: 15px; margin: 20px 0;">
        <h4 style="color: #0b5394; margin: 0 0 10px 0;">Datos del comprobante</h4>
        <p style="margin: 6px 0;"><strong>Factura:</strong> ${nroFactura}</p>
        <p style="margin: 6px 0;"><strong>Cuenta:</strong> ${cuenta}</p>
        <p style="margin: 6px 0;"><strong>Cliente:</strong> ${cliente}</p>
      </div>
      <div style="background: #f0f8f0; border: 1px solid #4caf50; border-radius: 5px; padding: 12px; margin: 20px 0;">
        <p style="margin: 0; text-align: center;"><strong>Estado SRI:</strong> <span style="color: #2e7d32; font-weight: bold;">AUTORIZADO</span></p>
      </div>
      <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 5px; padding: 15px; margin: 20px 0;">
        <h4 style="color: #856404; margin-top: 0;">Documentos adjuntos</h4>
        <p style="margin: 5px 0;">• <strong>Factura en PDF</strong> - Documento legible</p>
        <p style="margin: 5px 0;">• <strong>Archivo XML</strong> - Comprobante electronico oficial</p>
      </div>
      <div style="background: #fff3f3; border: 1px solid #dc3545; border-radius: 5px; padding: 15px; margin: 25px 0;">
        <h4 style="color: #dc3545; margin-top: 0; text-align: center;">IMPORTANTE</h4>
        <p style="margin: 10px 0; text-align: center; font-weight: bold;">Este es un mensaje automatico, por favor no responda a este correo.</p>
      </div>
      <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
        <p style="margin: 0; color: #666;">Gracias por confiar en nuestros servicios</p>
        <p style="margin: 10px 0 0 0; font-weight: bold; color: #0b5394;">Atentamente,<br>EPMAPA-T</p>
      </div>
      <div style="text-align: center; margin-top: 20px; padding-top: 15px; border-top: 1px solid #eee; font-size: 12px; color: #999;">
        <p style="margin: 0;">© ${anio} EPMAPA-T. Todos los derechos reservados.</p>
      </div>
    </div>`;
  }
}

interface Fec_factura {
  idfactura: number;
  claveacceso: String;
  secuencial: String;
  xmlautorizado: String;
  errores: String;
  estado: String;
  establecimiento: String;
  puntoemision: String;
  direccionestablecimiento: String;
  fechaemision: Date;
  tipoidentificacioncomprador: String;
  guiaremision: String;
  razonsocialcomprador: String;
  identificacioncomprador: String;
  direccioncomprador: String;
  telefonocomprador: String;
  emailcomprador: String;
  concepto: String;
  referencia: String;
  recaudador: String;
}
interface Fec_factura_detalles {
  idfacturadetalle: number;
  idfactura: number;
  codigoprincipal: String;
  descripcion: String;
  cantidad: number;
  preciounitario: number;
  descuento: number;
}
interface Fec_factura_detalles_impuestos {
  idfacturadetalleimpuestos: number;
  idfacturadetalle: number;
  codigoimpuesto: String;
  codigoporcentaje: String;
  baseimponible: number;
}
interface Fec_factura_pagos {
  idfacturapagos: number;
  idfactura: number;
  formapago: String;
  total: number;
  plazo: number;
  unidadtiempo: String;
}
interface ReenvioErrorItem {
  idfactura: number;
  numeroFactura: string;
  cliente: string;
  estadoHttp: number | null;
  resumen: string;
  detalle: string;
}

interface ReenvioErrorDetalle {
  estadoHttp: number | null;
  resumen: string;
  detalle: string;
}

function obtenerFechaActualString(fecha: Date) {
  const milisegundos = fecha.getTime(); // Obtener milisegundos desde la fecha
  const fechaActual = new Date(milisegundos);
  const anio = fechaActual.getFullYear();
  const mes = fechaActual.getMonth() + 1; // Los meses en JavaScript van de 0 a 11
  const dia = fechaActual.getDate();
  // Formatear la fecha a string con el formato deseado
  return `${anio}-${mes.toString().padStart(2, '0')}-${dia
    .toString()
    .padStart(2, '0')}`;
}

//Transforma la fecha: opcion 1: para la clave de acceso sin slash opcion=2 para el XML con slash
function formatearFecha(opcion: number, fecha: string): string {
  const dia = fecha.slice(8, 11);
  const mes = fecha.slice(5, 7);
  const año = fecha.slice(0, 4);
  if (opcion == 1) return `${dia}${mes}${año}`;
  else return `${dia}/${mes}/${año}`;
}

//Código numérico de la Clave de acceso
function codigoNumerico(as_numero: string): string {
  let ls_rtn = '';
  for (let li_i = as_numero.length - 1; li_i >= 0; li_i--) {
    ls_rtn += as_numero.charAt(li_i);
  }
  return ls_rtn;
}

function modulo11(as_clave: string): string {
  //Clave al reves
  let ls_evalc = '';
  for (let li_i = 47; li_i >= 0; li_i--) {
    ls_evalc += as_clave.charAt(li_i);
  }

  //Multiplica cada caracter por (2,3,4,5,6,7) y acumula
  let ll_kont = 0;
  let ll_total = 0;
  const multiplicadores = [2, 3, 4, 5, 6, 7]; // Arreglo de multiplicadores
  for (let li_i = 0; li_i < ls_evalc.length; li_i++) {
    const ll_numero = parseInt(ls_evalc.charAt(li_i), 10);
    const ll_producto = ll_numero * multiplicadores[ll_kont]; // Aplica el multiplicador
    ll_total += ll_producto;
    ll_kont = (ll_kont + 1) % 6; // Actualiza el contador cíclico (0-5)
  }

  //Calcula el Residuo y el Dígito verificador
  let ll_residuo = ll_total % 11;
  let ll_rtn = 11 - ll_residuo;

  //Cambia 11 a 0 y 10 a 1
  let ls_rtn: string;
  switch (ll_rtn) {
    case 11:
      ls_rtn = '0';
      break;
    case 10:
      ls_rtn = '1';
      break;
    default:
      ls_rtn = ll_rtn.toString();
  }
  return ls_rtn;
}
