import { Component, OnInit, OnDestroy, AfterViewInit, ElementRef, HostListener } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, Subject, filter, takeUntil } from 'rxjs';
import { AdminOnlyGuard } from '../servicios/administracion/admin-only.guard';
import { AutorizaService } from '../compartida/autoriza.service';
import { ColoresService } from '../compartida/colores.service';
import { TicketApiService } from '../features/tickets/ticket-api.service';
import { PerfilAccesoService } from '../servicios/administracion/perfil-acceso.service';

@Component({
  selector: 'app-main-sidebar',
  templateUrl: './main-sidebar.component.html',
  styleUrls: ['./main-sidebar.component.css'],
})
export class MainSidebarComponent implements OnInit, OnDestroy, AfterViewInit {
  fondo1: number;
  private _sessionLog = new BehaviorSubject<boolean>(false);
  puedeAprobarCondonaciones = false;
  puedeUsarTickets = false;
  private readonly mobileBreakpoint = 992;
  private permissionsUserId = 0;
  private permissionRevision = 0;
  private readonly destroy$ = new Subject<void>();
  private readonly blockDisabled = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest('.nav-link.disabled') : null;
    if (!target || !this.host.nativeElement.contains(target)) return;
    if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  constructor(
    public authService: AutorizaService,
    private router: Router,
    private perfilAcceso: PerfilAccesoService,
    private coloresService: ColoresService,
    private ticketsApi: TicketApiService,
    private host: ElementRef<HTMLElement>
  ) {}

  ngOnInit(): void {
    const fondoActual = sessionStorage.getItem('fondoActual')?.toString();
    this.fondo1 = +fondoActual!;

    if (!this.authService.sessionlog && !this.authService.canActivate()) {
      this.router.navigate(['/inicio']);
    }

    this.refreshPermissionsForCurrentUser();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntil(this.destroy$)).subscribe(() => {
      this.refreshPermissionsForCurrentUser();
    });
  }

  ngAfterViewInit(): void {
    this.host.nativeElement.addEventListener('click', this.blockDisabled, true);
    this.host.nativeElement.addEventListener('keydown', this.blockDisabled, true);
  }

  ngOnDestroy(): void {
    this.permissionRevision++;
    this.destroy$.next();
    this.destroy$.complete();
    this.host.nativeElement.removeEventListener('click', this.blockDisabled, true);
    this.host.nativeElement.removeEventListener('keydown', this.blockDisabled, true);
  }

  @HostListener('window:permissions-updated')
  onPermissionsUpdated(): void {
    const userId = this.resolveUserId();
    if (userId) this.refreshFeatureAccess(userId);
  }

  private refreshPermissionsForCurrentUser(): void {
    const userId = this.resolveUserId();
    if (!userId) {
      this.permissionsUserId = 0;
      this.permissionRevision++;
      this.puedeUsarTickets = false;
      this.puedeAprobarCondonaciones = false;
      return;
    }
    if (userId === this.permissionsUserId) return;
    this.permissionsUserId = userId;
    this.perfilAcceso.loadForCurrentUser().pipe(takeUntil(this.destroy$)).subscribe();
    this.refreshFeatureAccess(userId);
  }

  private refreshFeatureAccess(userId: number): void {
    const revision = ++this.permissionRevision;
    this.puedeUsarTickets = false;
    this.puedeAprobarCondonaciones = false;
    this.loadCondonacionesApprovalAccess(userId, revision);
    this.ticketsApi.options().pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { if (this.permissionRevision === revision && this.resolveUserId() === userId) this.puedeUsarTickets = true; },
      error: () => { if (this.permissionRevision === revision) this.puedeUsarTickets = false; }
    });
  }

  canRoute(path: string): boolean {
    const userId = this.resolveUserId();
    if (!userId) return false;
    if (path === 'atencion/tickets') return this.puedeUsarTickets;
    const route = this.router.config.find(item => item.path === path);
    if (!route) return false;
    if (userId === 1) return true;
    if (route.data?.['adminUserOnly']) return false;
    const moduleId = path.startsWith('admin/') || ['usuarios', 'documentos', 'reportesjr', 'definir', 'tabla4'].includes(path) ? 7
      : path.startsWith('gd/') || path.startsWith('tthh/') ? 12
      : path.startsWith('th-') || path === 'personal' ? 5
      : path.startsWith('cv-') || ['remision', 'condonaciones', 'condonaciones-pendientes'].includes(path) ? 6
      : this.authService.modulo === 2 ? 2 : 1;
    if (!this.perfilAcceso.hasModule(moduleId)) return false;
    const adminGuard = route.canActivate?.includes(AdminOnlyGuard);
    if (adminGuard && !route.data?.['windowPermission']) return false;
    const name = String(route.data?.['windowPermission'] || path)
      .replace(/^(add|modi|modificar|info|detalle|detalles|imp|gene|control|buscar|anular|impor)[-_]?/, '');
    const mutation = /^(add|modi|modificar|anular|gene|forms)[-_]?/.test(path);
    const minimum = Number(route.data?.['minPermission'] ?? (mutation ? 2 : 1));
    return this.perfilAcceso.hasWindowPermission(name, minimum);
  }

  navUsuario() {
    if (this.authService.idusuario == 1) {
      this.router.navigateByUrl('/usuarios');
    } else {
      sessionStorage.setItem(
        'idusuarioToModi',
        this.authService.idusuario.toString()
      );
      this.router.navigate(['/modi-usuario']);
    }
  }

  sessionLog$ = this._sessionLog.asObservable();

  get sessionlog(): boolean {
    return this._sessionLog.value;
  }

  login() {
    this._sessionLog.next(true);
  }

  logout() {
    this._sessionLog.next(false);
  }

  private resolveUserId(): number {
    if (this.authService.idusuario) return this.authService.idusuario;
    try {
      const raw = sessionStorage.getItem('abc');
      if (!raw) return 0;
      const decoded = JSON.parse(atob(raw));
      return +decoded?.idusuario || 0;
    } catch {
      return 0;
    }
  }

  canWindowPermission(nombre: string, minimo: number): boolean {
    return this.perfilAcceso.hasWindowPermission(nombre, minimo);
  }

  canSection(code: string): boolean {
    return this.perfilAcceso.hasSection(code);
  }

  canAnySection(codes: string[]): boolean {
    if (this.authService.idusuario == 1) return true;
    return codes.some((c) => this.canSection(c));
  }

  canAnyWindowPermission(windows: string[], minimo: number): boolean {
    if (this.authService.idusuario == 1) return true;
    return windows.some((windowName) =>
      this.canWindowPermission(windowName, minimo)
    );
  }

  private async loadCondonacionesApprovalAccess(userId: number, revision: number): Promise<void> {
    if (userId === 1) {
      this.puedeAprobarCondonaciones = true;
      return;
    }
    try {
      const permission = await this.coloresService.getRolePermission(userId, 'condonaciones-pendientes');
      if (this.permissionRevision === revision && this.resolveUserId() === userId) {
        this.puedeAprobarCondonaciones = permission >= 3;
      }
    } catch {
      if (this.permissionRevision === revision) this.puedeAprobarCondonaciones = false;
    }
  }

  closeSidebar(): void {
    if (window.innerWidth < this.mobileBreakpoint) {
      document.body.classList.remove('sidebar-open');
      document.body.classList.add('sidebar-collapse');
    }
  }
}
