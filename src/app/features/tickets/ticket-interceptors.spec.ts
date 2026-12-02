import { HttpRequest, HttpResponse, HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { WritePermissionInterceptor } from '../../compartida/write-permission.interceptor';
import { ServiceErrorInterceptor } from '../../compartida/service-error.interceptor';
describe('Integración de interceptores de tickets', () => {
  it('delega escrituras ?nicamente de la API de tickets al permiso del servidor', () => {
    const raw = { handle: jasmine.createSpy().and.returnValue(of(new HttpResponse({body:[]}))) };
    const next = { handle: jasmine.createSpy().and.returnValue(of(new HttpResponse({body:{}}))) };
    const interceptor = new WritePermissionInterceptor(raw as any, {url:'/atencion/tickets/1'} as any);
    interceptor.intercept(new HttpRequest('POST', `${environment.API_URL}/api/v1/tickets/1/transiciones`, {}), next).subscribe();
    expect(next.handle).toHaveBeenCalled(); expect(raw.handle).not.toHaveBeenCalled();
  });
  it('mantiene la pantalla de tickets ante fallo de red para permitir reintentos idempotentes', () => {
    const router = jasmine.createSpyObj('router',['navigate']); router.url = '/atencion/tickets/nuevo';
    const interceptor = new ServiceErrorInterceptor(router);
    const next = { handle: () => throwError(() => new HttpErrorResponse({status:503})) };
    interceptor.intercept(new HttpRequest('POST', `${environment.API_URL}/api/v1/tickets`, {}), next).subscribe({error:()=>{}});
    expect(router.navigate).not.toHaveBeenCalled();
    interceptor.intercept(new HttpRequest('GET', `${environment.API_URL}/reclamos`), next).subscribe({error:()=>{}});
    expect(router.navigate).toHaveBeenCalled();
  });
});
