import { FormBuilder } from '@angular/forms';
import { of, throwError, Subject } from 'rxjs';
import { TicketCreateComponent } from './ticket-create.component';
import { TicketDetailComponent } from './ticket-detail.component';
import { TicketListComponent } from './ticket-list.component';
import { TicketApiService, Ticket, TicketOptions } from './ticket-api.service';
import { convertToParamMap } from '@angular/router';
const options: TicketOptions = { actor: { id: 1, global: true, supervisor: true }, tipos: [{ id: 1, nombre: 'Fuga' }], responsables: [{ id: 1, nombre: 'Supervisor' }] };
const ticket: Ticket = { id: 1, folio: 'AT-2026-000001', version: 3, estado: 'EN_ATENCION', canal: 'WEB', tipoReclamoId: 1, descripcion: 'Fuga', solicitante: 'Prueba', direccion: null, responsableUsuarioId: 1, creadoPor: 1, createdAt: '2026-11-16T12:00:00Z', resolvedAt: null, closedAt: null };
describe('Pantallas de tickets', () => {
  let api: jasmine.SpyObj<TicketApiService>;
  beforeEach(() => { api = jasmine.createSpyObj('api', ['options','list','get','create','history','assign','transition']); api.options.and.returnValue(of(options)); api.get.and.returnValue(of(ticket)); api.history.and.returnValue(of([])); });
  it('reintenta el alta con exactamente la misma clave y cuerpo', () => {
    const page = new TicketCreateComponent(new FormBuilder(), api, jasmine.createSpyObj('router',['navigate'])); page.ngOnInit();
    page.form.setValue({ canal: 'WEB', tipoReclamoId: 1, solicitante: ' Prueba ', descripcion: ' Fuga ', direccion: '' });
    api.create.and.returnValue(throwError(() => ({status: 500}))); page.submit(); page.submit();
    expect(api.create.calls.count()).toBe(2); expect(api.create.calls.argsFor(0)).toEqual(api.create.calls.argsFor(1)); expect(page.form.disabled).toBeTrue();
    page.ngOnDestroy();
  });
  it('impide doble envío mientras el registro está pendiente y rechaza espacios', () => {
    const page = new TicketCreateComponent(new FormBuilder(), api, jasmine.createSpyObj('router',['navigate'])); page.ngOnInit();
    page.form.patchValue({ solicitante: ' ', descripcion: ' ', tipoReclamoId: 1 }); page.submit(); expect(api.create).not.toHaveBeenCalled();
    page.form.patchValue({ solicitante: 'Prueba', descripcion: 'Fuga' }); api.create.and.returnValue(new Subject<Ticket>()); page.submit(); page.submit(); expect(api.create.calls.count()).toBe(1); page.ngOnDestroy();
  });
  it('elimina el requisito de solución al cambiar a una acción que no resuelve', () => {
    const route = { snapshot: { paramMap: convertToParamMap({id:'1'}) }, paramMap: of(convertToParamMap({id:'1'})) };
    const page = new TicketDetailComponent(route as any, api, new FormBuilder()); page.ngOnInit();
    page.transition.patchValue({estado:'RESUELTO',motivo:'Prueba'}); expect(page.transition.controls.solucion.invalid).toBeTrue();
    page.transition.controls.estado.setValue('EN_ESPERA'); expect(page.transition.valid).toBeTrue(); page.ngOnDestroy();
  });
  it('no carga la bandeja cuando no hay permiso', () => {
    api.options.and.returnValue(throwError(() => ({status: 403}))); const page = new TicketListComponent(api); page.ngOnInit(); expect(api.list).not.toHaveBeenCalled(); expect(page.authorized).toBeFalse(); expect(page.error).toContain('permiso'); page.ngOnDestroy();
  });
  it('exige solución y bloquea nuevos comandos después de un conflicto', () => {
    const route = { snapshot: { paramMap: convertToParamMap({id:'1'}) }, paramMap: of(convertToParamMap({id:'1'})) };
    const page = new TicketDetailComponent(route as any, api, new FormBuilder()); page.ngOnInit();
    page.transition.setValue({ estado: 'RESUELTO', motivo: 'Finalizado', solucion: ' ' }); page.changeState(); expect(api.transition).not.toHaveBeenCalled();
    page.transition.controls.solucion.setValue('Reparación'); api.transition.and.returnValue(throwError(() => ({status:409}))); page.changeState(); expect(page.stale).toBeTrue(); page.changeState(); expect(api.transition.calls.count()).toBe(1); page.ngOnDestroy();
  });
});
