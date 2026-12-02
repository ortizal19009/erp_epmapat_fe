import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { TicketCreateComponent } from './ticket-create.component';
import { TicketDetailComponent } from './ticket-detail.component';
import { TicketApiService } from './ticket-api.service';
describe('Plantillas de tickets', () => {
  let api: jasmine.SpyObj<TicketApiService>;
  beforeEach(async () => {
    api = jasmine.createSpyObj('api',['options','get','history']);
    api.options.and.returnValue(of({actor:{id:2,global:false,supervisor:false},tipos:[{id:1,nombre:'Fuga'}],responsables:[]}));
    api.get.and.returnValue(of({id:1,folio:'AT-2026-000001',estado:'EN_ATENCION',version:1,canal:'WEB',tipoReclamoId:1,descripcion:'Fuga de prueba',solicitante:'Prueba',direccion:null,responsableUsuarioId:2,creadoPor:2,createdAt:'2026-11-16T12:00:00Z',resolvedAt:null,closedAt:null}));
    api.history.and.returnValue(of([]));
    await TestBed.configureTestingModule({imports:[TicketCreateComponent,TicketDetailComponent,RouterTestingModule],providers:[{provide:TicketApiService,useValue:api},{provide:ActivatedRoute,useValue:{paramMap:of(convertToParamMap({id:'1'})),snapshot:{paramMap:convertToParamMap({id:'1'})}}}]}).compileComponents();
  });
  it('presenta el catálogo real en el formulario de registro', () => {
    const fixture = TestBed.createComponent(TicketCreateComponent); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#ticket-tipo').textContent).toContain('Fuga');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Nuevo ticket');
  });
  it('muestra detalle e historial sin acciones de supervisor para un operador', () => {
    const fixture = TestBed.createComponent(TicketDetailComponent); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('AT-2026-000001');
    expect(fixture.nativeElement.textContent).toContain('Historial de atención');
    expect(fixture.nativeElement.querySelector('#ticket-responsable')).toBeNull();
    expect(fixture.nativeElement.querySelector('#ticket-estado')).toBeNull();
  });
});
