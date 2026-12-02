import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { TicketApiService, nextStates } from './ticket-api.service';
describe('Ticket API', () => {
  let api: TicketApiService; let http: HttpTestingController;
  const base = `${environment.API_URL}/api/v1/tickets`;
  beforeEach(() => { TestBed.configureTestingModule({ imports: [HttpClientTestingModule] }); api = TestBed.inject(TicketApiService); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('envía la clave de idempotencia y pagina en servidor', () => {
    api.create({ canal: 'WEB', tipoReclamoId: 1, descripcion: 'Prueba', solicitante: 'Prueba', direccion: null }, 'same-key').subscribe();
    const create = http.expectOne(base); expect(create.request.headers.get('Idempotency-Key')).toBe('same-key'); create.flush({ id: 1 });
    api.list(2, 20).subscribe(); const list = http.expectOne(req => req.url === base && req.params.get('page') === '2'); expect(list.request.params.get('size')).toBe('20'); list.flush([]);
  });
  it('envía versión en los comandos y nunca auditoría del cliente', () => {
    api.assign(4, 3, 8, 'Inspección').subscribe(); const assign = http.expectOne(`${base}/4/asignaciones`);
    expect(assign.request.body).toEqual({ version: 3, responsableUsuarioId: 8, motivo: 'Inspección' }); assign.flush({});
    api.transition(4, 4, 'RESUELTO', 'Trabajo completo', 'Reparación').subscribe(); const change = http.expectOne(`${base}/4/transiciones`);
    expect(change.request.body.version).toBe(4); expect(change.request.body.usucrea).toBeUndefined(); change.flush({});
  });
  it('no ofrece cierre directo ni salidas de estados finales', () => {
    expect(nextStates('PENDIENTE_ASIGNACION')).not.toContain('CERRADO'); expect(nextStates('CANCELADO')).toEqual([]); expect(nextStates('CERRADO')).toEqual(['EN_ATENCION']);
  });
});
