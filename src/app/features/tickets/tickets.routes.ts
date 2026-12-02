import { Injectable, NgModule } from '@angular/core';
import { CanActivate, Router, RouterModule, Routes } from '@angular/router';
import { AutorizaService } from 'src/app/compartida/autoriza.service';
import { TicketListComponent } from './ticket-list.component';
import { TicketCreateComponent } from './ticket-create.component';
import { TicketDetailComponent } from './ticket-detail.component';

@Injectable({ providedIn: 'root' })
export class TicketSessionGuard implements CanActivate {
  constructor(private auth: AutorizaService, private router: Router) {}
  canActivate() {
    if (this.auth.sessionlog || this.auth.canActivate()) return true;
    return this.router.createUrlTree(['/inicio']);
  }
}
const routes: Routes = [
  { path: '', component: TicketListComponent, canActivate: [TicketSessionGuard] },
  { path: 'nuevo', component: TicketCreateComponent, canActivate: [TicketSessionGuard] },
  { path: ':id', component: TicketDetailComponent, canActivate: [TicketSessionGuard] }
];
@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class TicketsRoutingModule {}
