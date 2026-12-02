import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, NavigationEnd } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject } from 'rxjs';
import { MainSidebarComponent } from './main-sidebar.component';
import { AutorizaService } from '../compartida/autoriza.service';
import { PerfilAccesoService } from '../servicios/administracion/perfil-acceso.service';
import { ColoresService } from '../compartida/colores.service';
import { TicketApiService, TicketOptions } from '../features/tickets/ticket-api.service';
import { AdminOnlyGuard } from '../servicios/administracion/admin-only.guard';

@Component({template: ''}) class SidebarStubComponent {}
const options: TicketOptions = {actor:{id:2,global:false,supervisor:false},tipos:[],responsables:[]};
describe('MainSidebarComponent access and template', () => {
 let fixture: ComponentFixture<MainSidebarComponent>; let component: MainSidebarComponent;
 let auth: any; let profile: any; let tickets: any; let colors: any; let levels: Record<string,number>;
 beforeEach(async () => {
  sessionStorage.removeItem('abc');
  levels = {clientes:1};
  auth = {sessionlog:true,idusuario:2,modulo:1,alias:'Usuario de prueba',canActivate:()=>true};
  profile = {loadForCurrentUser:()=>of(true), hasWindowPermission:(name:string,min:number)=>(levels[name]||0)>=min,hasSection:()=>false,hasModule:jasmine.createSpy().and.returnValue(true)};
  colors = {getRolePermission:jasmine.createSpy().and.returnValue(Promise.resolve(1))};
  tickets = {options:jasmine.createSpy().and.returnValue(of(options))};
  await TestBed.configureTestingModule({declarations:[MainSidebarComponent,SidebarStubComponent],imports:[RouterTestingModule.withRoutes([
   {path:'clientes',component:SidebarStubComponent},{path:'mora-abonados',component:SidebarStubComponent},{path:'atencion/tickets',component:SidebarStubComponent},
   {path:'personal',component:SidebarStubComponent},{path:'gd/dashboard',component:SidebarStubComponent},
   {path:'admin/access-control',component:SidebarStubComponent,canActivate:[AdminOnlyGuard],data:{windowPermission:'admin-access-control',minPermission:5}},
   {path:'admin/configuracion-impresion',component:SidebarStubComponent,canActivate:[AdminOnlyGuard]}
  ])],providers:[{provide:AutorizaService,useValue:auth},{provide:PerfilAccesoService,useValue:profile},{provide:ColoresService,useValue:colors},{provide:TicketApiService,useValue:tickets}]}).compileComponents();
  fixture=TestBed.createComponent(MainSidebarComponent);component=fixture.componentInstance;fixture.detectChanges();
 });
 afterEach(()=>{sessionStorage.removeItem('abc');fixture.destroy();});
 it('requires window permission and an existing destination',()=>{
  expect(component.canRoute('clientes')).toBeTrue();expect(component.canRoute('missing')).toBeFalse();
  levels['clientes']=0;expect(component.canRoute('clientes')).toBeFalse();
 });
 it('respects the route minimum and admin-only destinations',()=>{
  levels['admin-access-control']=1;expect(component.canRoute('admin/access-control')).toBeFalse();
  levels['admin-access-control']=5;expect(component.canRoute('admin/access-control')).toBeTrue();
  expect(component.canRoute('admin/configuracion-impresion')).toBeFalse();
 });
 it('requires the module used by the route guard',()=>{
  levels['gd/dashboard']=1;profile.hasModule.and.callFake((id:number)=>id!==12);
  expect(component.canRoute('gd/dashboard')).toBeFalse();expect(profile.hasModule).toHaveBeenCalledWith(12);
 });
 it('does not grant ticket access merely because the user is admin',()=>{
  auth.idusuario=1;component.puedeUsarTickets=false;expect(component.canRoute('clientes')).toBeTrue();expect(component.canRoute('atencion/tickets')).toBeFalse();
 });
 it('blocks disabled destinations before click and keyboard handlers',()=>{
  levels['clientes']=0;fixture.detectChanges();const link=fixture.nativeElement.querySelector('a[routerlink="/clientes"]');
  expect(link.getAttribute('aria-disabled')).toBe('true');expect(link.getAttribute('tabindex')).toBe('-1');
  const listener=jasmine.createSpy();link.addEventListener('click',listener);
  const click=new MouseEvent('click',{bubbles:true,cancelable:true});link.dispatchEvent(click);
  expect(click.defaultPrevented).toBeTrue();expect(listener).not.toHaveBeenCalled();
  const key=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});link.dispatchEvent(key);expect(key.defaultPrevented).toBeTrue();
 });
 it('keeps Tickets under Tramites and opens the group for the active route',fakeAsync(()=>{
  TestBed.inject(Router).navigateByUrl('/atencion/tickets');tick();fixture.detectChanges();tick();fixture.detectChanges();
  const link=fixture.nativeElement.querySelector('a[routerlink="/atencion/tickets"]');
  expect(link.closest('ul.nav-treeview')).not.toBeNull();expect(link.closest('ul.nav-treeview').parentElement.classList.contains('menu-open')).toBeTrue();
  expect(link.classList.contains('active')).toBeTrue();expect(link.getAttribute('aria-current')).toBe('page');
 }));
 it('does not block Consumo Agua for a user with only Mora permission',()=>{
  levels={ 'mora-abonados':1 };fixture.detectChanges();
  const link=fixture.nativeElement.querySelector('a[routerlink="/mora-abonados"]');const group=link.closest('ul.nav-treeview').parentElement.closest('ul.nav-treeview').parentElement;
  expect(group.querySelector('a').classList.contains('disabled')).toBeFalse();
 });
 it('clears feature permissions on logout and ignores an old response',()=>{
  const pending=new Subject<TicketOptions>();tickets.options.and.returnValue(pending);component.onPermissionsUpdated();
  auth.idusuario=0;(component as any).refreshPermissionsForCurrentUser();pending.next(options);
  expect(component.puedeUsarTickets).toBeFalse();expect(component.puedeAprobarCondonaciones).toBeFalse();
 });
 it('ignores delayed approval rights from a previous user',fakeAsync(()=>{
  let complete!: (permission:number)=>void;colors.getRolePermission.and.returnValue(new Promise<number>(resolve=>complete=resolve));
  component.onPermissionsUpdated();auth.idusuario=3;colors.getRolePermission.and.returnValue(Promise.resolve(1));(component as any).refreshPermissionsForCurrentUser();complete(5);tick();
  expect(component.puedeAprobarCondonaciones).toBeFalse();
 }));
 it('rechecks dedicated rights when permissions are updated',()=>{
  tickets.options.calls.reset();window.dispatchEvent(new Event('permissions-updated'));expect(tickets.options).toHaveBeenCalledTimes(1);
 });
});
