import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { TicketApiService, TicketCreate, TicketOptions, ticketError } from './ticket-api.service';

export const notBlank = (control: AbstractControl) => String(control.value || '').trim() ? null : { required: true };
@Component({ selector: 'app-ticket-create', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './ticket-create.component.html', styleUrls: ['./tickets.css'] })
export class TicketCreateComponent implements OnInit, OnDestroy {
  options?: TicketOptions; loading = false; saving = false; error = ''; uncertain = false;
  private intent?: { body: TicketCreate; key: string }; private destroy$ = new Subject<void>();
  form = this.fb.group({ canal: ['PRESENCIAL', Validators.required], tipoReclamoId: [null as number | null, Validators.required],
    solicitante: ['', [notBlank, Validators.maxLength(200)]], descripcion: ['', [notBlank, Validators.maxLength(10000)]], direccion: ['', Validators.maxLength(500)] });
  constructor(private fb: FormBuilder, private api: TicketApiService, private router: Router) {}
  ngOnInit() { this.load(); }
  load() { this.loading = true; this.error = ''; this.api.options().pipe(takeUntil(this.destroy$), finalize(() => this.loading = false)).subscribe({ next: value => this.options = value, error: e => this.error = ticketError(e) }); }
  submit() {
    if (this.saving || !this.options) return;
    if (!this.intent) {
      this.form.markAllAsTouched(); if (this.form.invalid) return;
      const value = this.form.getRawValue();
      this.intent = { key: 'web-' + Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''), body: { canal: value.canal!, tipoReclamoId: Number(value.tipoReclamoId), solicitante: value.solicitante!.trim(), descripcion: value.descripcion!.trim(), direccion: value.direccion?.trim() || null } };
    }
    this.saving = true; this.error = ''; this.form.disable();
    this.api.create(this.intent.body, this.intent.key).pipe(takeUntil(this.destroy$), finalize(() => this.saving = false)).subscribe({
      next: ticket => { this.intent = undefined; this.router.navigate(['/atencion/tickets', ticket.id]); },
      error: error => {
        this.error = ticketError(error);
        this.uncertain = ![400, 401, 403, 422].includes(error?.status);
        if (this.uncertain) this.error += ' Reintente esta misma solicitud sin salir de la página para evitar duplicados.';
        else { this.intent = undefined; this.form.enable(); }
      }
    });
  }
  ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }
}
