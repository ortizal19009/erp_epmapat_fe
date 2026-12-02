import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, switchMap, takeUntil } from 'rxjs/operators';
import { TicketApiService, Ticket, STATE_LABELS, ticketError } from './ticket-api.service';

@Component({ selector: 'app-ticket-list', standalone: true, imports: [CommonModule, RouterModule],
  templateUrl: './ticket-list.component.html', styleUrls: ['./tickets.css'] })
export class TicketListComponent implements OnInit, OnDestroy {
  tickets: Ticket[] = []; page = 0; readonly size = 20; loading = false; error = ''; authorized = false;
  readonly labels = STATE_LABELS; private destroy$ = new Subject<void>();
  constructor(private api: TicketApiService) {}
  ngOnInit() { this.load(0); }
  load(page: number) {
    if (this.loading) return;
    this.loading = true; this.error = ''; this.authorized = false;
    this.api.options().pipe(switchMap(() => { this.authorized = true; return this.api.list(page, this.size); }),
      takeUntil(this.destroy$), finalize(() => this.loading = false)).subscribe({
        next: rows => { this.tickets = rows; this.page = page; }, error: error => { this.tickets = []; this.error = ticketError(error); }
      });
  }
  ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }
}
