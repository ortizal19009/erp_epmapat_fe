import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, Observable, Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { TicketApiService, Ticket, TicketEvent, TicketOptions, TicketState, STATE_LABELS, nextStates, ticketError } from './ticket-api.service';
import { notBlank } from './ticket-create.component';

@Component({ selector: 'app-ticket-detail', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './ticket-detail.component.html', styleUrls: ['./tickets.css'] })
export class TicketDetailComponent implements OnInit, OnDestroy {
  ticket?: Ticket; options?: TicketOptions; events: TicketEvent[] = [];
  loading = false; saving = false; historyLoading = false; error = ''; historyError = ''; success = ''; stale = false;
  page = 0; readonly size = 20; readonly labels = STATE_LABELS; private destroy$ = new Subject<void>();
  assignment = this.fb.group({ responsable: [null as number | null, Validators.required], motivo: ['', [notBlank, Validators.maxLength(4000)]] });
  transition = this.fb.group({ estado: ['' as TicketState | '', Validators.required], motivo: ['', [notBlank, Validators.maxLength(4000)]], solucion: ['', Validators.maxLength(10000)] });
  constructor(private route: ActivatedRoute, private api: TicketApiService, private fb: FormBuilder) {}
  ngOnInit() {
    this.transition.controls.estado.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(state => {
      const solution = this.transition.controls.solucion;
      solution.setValidators(state === 'RESUELTO' ? [notBlank, Validators.maxLength(10000)] : [Validators.maxLength(10000)]);
      solution.updateValueAndValidity({ emitEvent: false });
    });
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(() => this.load());
  }
  get states() { return this.ticket ? nextStates(this.ticket.estado) : []; }
  get canAssign() { return !!this.options?.actor.supervisor && !!this.ticket && ['PENDIENTE_ASIGNACION', 'ASIGNADO', 'EN_ATENCION'].includes(this.ticket.estado); }
  get responsable() { return this.options?.responsables.find(r => r.id === this.ticket?.responsableUsuarioId)?.nombre || (this.ticket?.responsableUsuarioId ? `Usuario #${this.ticket.responsableUsuarioId}` : 'Sin asignar'); }
  get tipo() { return this.options?.tipos.find(t => t.id === this.ticket?.tipoReclamoId)?.nombre || '?'; }
  load() {
    if (this.loading || this.saving) return;
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isSafeInteger(id) || id <= 0) { this.error = 'El identificador del ticket no es válido.'; return; }
    this.loading = true; this.error = ''; this.success = ''; this.historyError = '';
    forkJoin({ options: this.api.options(), ticket: this.api.get(id) }).pipe(takeUntil(this.destroy$), finalize(() => this.loading = false)).subscribe({
      next: data => { this.options = data.options; this.ticket = data.ticket; this.stale = false; this.assignment.reset(); this.transition.reset({ estado: '', motivo: '', solucion: '' }); this.loadHistory(0); },
      error: error => { this.ticket = undefined; this.error = ticketError(error); }
    });
  }
  loadHistory(page: number) {
    if (!this.ticket || this.historyLoading) return;
    this.historyLoading = true; this.historyError = '';
    this.api.history(this.ticket.id, page, this.size).pipe(takeUntil(this.destroy$), finalize(() => this.historyLoading = false)).subscribe({ next: events => { this.events = events; this.page = page; }, error: error => this.historyError = ticketError(error) });
  }
  assign() {
    this.assignment.markAllAsTouched();
    if (!this.ticket || !this.canAssign || this.assignment.invalid || this.saving || this.stale) return;
    const value = this.assignment.getRawValue();
    this.save(this.api.assign(this.ticket.id, this.ticket.version, Number(value.responsable), value.motivo!.trim()), 'Responsable asignado.');
  }
  changeState() {
    this.transition.markAllAsTouched();
    if (!this.ticket || !this.options?.actor.supervisor || this.transition.invalid || this.saving || this.stale) return;
    const value = this.transition.getRawValue();
    if (!this.states.includes(value.estado as TicketState)) return;
    if (value.estado === 'RESUELTO' && !value.solucion?.trim()) { this.transition.controls.solucion.setErrors({ required: true }); return; }
    this.save(this.api.transition(this.ticket.id, this.ticket.version, value.estado as TicketState, value.motivo!.trim(), value.solucion?.trim() || null), 'Estado actualizado.');
  }
  private save(request: Observable<Ticket>, message: string) {
    this.saving = true; this.error = ''; this.success = '';
    request.pipe(takeUntil(this.destroy$), finalize(() => this.saving = false)).subscribe({
      next: ticket => { this.ticket = ticket; this.success = message; this.assignment.reset(); this.transition.reset({ estado: '', motivo: '', solucion: '' }); this.loadHistory(0); },
      error: error => { this.stale = error?.status === 409 || error?.status === 0 || error?.status >= 500; this.error = ticketError(error); if (this.stale) this.error += ' Actualice el detalle para verificar el resultado antes de volver a operar.'; }
    });
  }
  ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }
}
