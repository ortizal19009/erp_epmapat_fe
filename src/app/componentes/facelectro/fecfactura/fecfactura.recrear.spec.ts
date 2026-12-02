import { HttpErrorResponse, HttpClient } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { FecfacturaComponent } from './fecfactura.component';
import { FecfacturaService } from '../../../servicios/fecfactura.service';
import { environment } from '../../../../environments/environment';

describe('Recrear factura electronica', () => {
 let page: any; let service: any;
 beforeEach(() => {
  page=Object.create(FecfacturaComponent.prototype);
  service=jasmine.createSpyObj('fec',['recrearFacturaElectronica','deleteFecFactura','asegurarFacturaElectronica']);
  Object.assign(page,{idusuario:1,recreandoFactura:false,factura:{idfactura:17,estado:'E'},_facturas:[{idfactura:17,estado:'E'}],fec_facturas:[],fecfacService:service,swal:jasmine.createSpy(),setFactura:jasmine.createSpy().and.returnValue(Promise.resolve())});
  spyOn(window,'confirm').and.returnValue(true);
  spyOn(page,'construirVistaPreviaTributaria').and.returnValue(Promise.resolve({detalle:[],resumen:[]}));
 });
 it('reconstruye por una sola llamada sin borrar la cabecera y actualiza la vista', async () => {
  service.recrearFacturaElectronica.and.returnValue(of({idfactura:17,factura:{idfactura:17,estado:'I'},validacionSri:{detalle:[],resumen:[]}}));
  await page.reCreateFactura(17);
  expect(service.recrearFacturaElectronica).toHaveBeenCalledOnceWith(17);
  expect(service.deleteFecFactura).not.toHaveBeenCalled();expect(service.asegurarFacturaElectronica).not.toHaveBeenCalled();
  expect(page._facturas[0].estado).toBe('I');expect(page.setFactura).toHaveBeenCalled();expect(page.swal).toHaveBeenCalledWith('success',jasmine.any(String));expect(page.recreandoFactura).toBeFalse();
 });
 it('muestra el mensaje concreto del backend en lugar del error HTTP generico', async () => {
  service.recrearFacturaElectronica.and.returnValue(throwError(()=>new HttpErrorResponse({status:409,error:{message:'La factura ya esta autorizada'}})));
  await page.reCreateFactura(17);expect(page.swal).toHaveBeenCalledWith('error','La factura ya esta autorizada');expect(page.recreandoFactura).toBeFalse();
 });
 it('no opera facturas autorizadas o en proceso', async () => {
  for(const estado of ['A','O','X','P']) {page.factura.estado=estado;await page.reCreateFactura(17);}
  expect(service.recrearFacturaElectronica).not.toHaveBeenCalled();expect(window.confirm).not.toHaveBeenCalled();
 });
 it('rechaza usuarios distintos del administrador y cancelacion de la confirmacion', async () => {
  page.idusuario=2;await page.reCreateFactura(17);expect(window.confirm).not.toHaveBeenCalled();
  page.idusuario=1;(window.confirm as jasmine.Spy).and.returnValue(false);await page.reCreateFactura(17);expect(service.recrearFacturaElectronica).not.toHaveBeenCalled();
 });
 it('no borra ni regenera ante una validacion tributaria inconsistente', async () => {
  spyOn(page,'tieneInconsistenciasSri').and.returnValue(true);await page.reCreateFactura(17);
  expect(service.recrearFacturaElectronica).not.toHaveBeenCalled();expect(service.deleteFecFactura).not.toHaveBeenCalled();expect(page.recreandoFactura).toBeFalse();
 });
 it('impide dos solicitudes mientras esta pendiente la primera', async () => {
  const pending=new Subject<any>();service.recrearFacturaElectronica.and.returnValue(pending);
  const first=page.reCreateFactura(17);await Promise.resolve();await page.reCreateFactura(17);
  expect(service.recrearFacturaElectronica).toHaveBeenCalledTimes(1);pending.next({factura:{idfactura:17,estado:'I'}});pending.complete();await first;
 });
 it('no informa exito si no recibe la factura reconstruida',async()=>{
  service.recrearFacturaElectronica.and.returnValue(of({message:'No se encontro numero'}));await page.reCreateFactura(17);
  expect(page.swal).not.toHaveBeenCalledWith('success',jasmine.any(String));expect(page.setFactura).not.toHaveBeenCalled();
 });
});

describe('Contrato HTTP de recreacion',()=>{
 it('usa POST al comando de recreacion',()=>{
  TestBed.configureTestingModule({imports:[HttpClientTestingModule]});
  const service:any=Object.create(FecfacturaService.prototype);service.http=TestBed.inject(HttpClient);const http=TestBed.inject(HttpTestingController);
  service.recrearFacturaElectronica(17).subscribe();const request=http.expectOne(`${environment.API_URL}/fec_factura/17/recrear`);expect(request.request.method).toBe('POST');expect(request.request.body).toBeNull();request.flush({idfactura:17});http.verify();
 });
});
