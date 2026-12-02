import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/environments/environment';

export type TicketState = 'PENDIENTE_ASIGNACION' | 'ASIGNADO' | 'EN_ATENCION' | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'CANCELADO' | 'NO_PROCEDE';
export interface Ticket {
  id: number; folio: string; estado: TicketState; version: number; canal: string;
  tipoReclamoId: number; descripcion: string; solicitante: string; direccion: string | null;
  responsableUsuarioId: number | null; creadoPor: number; createdAt: string;
  resolvedAt: string | null; closedAt: string | null;
}
export interface TicketEvent {
  id: number; tipo: string; estadoAnterior: TicketState | null; estadoNuevo: TicketState;
  motivo: string; solucion: string | null; actorUsuarioId: number; ocurridoAt: string;
}
export interface TicketCreate { canal: string; tipoReclamoId: number; descripcion: string; solicitante: string; direccion: string | null; }
export interface TicketOptions {
  actor: { id: number; global: boolean; supervisor: boolean };
  tipos: { id: number; nombre: string }[]; responsables: { id: number; nombre: string }[];
}
@Injectable({ providedIn: 'root' })
export class TicketApiService {
  private readonly base = `${environment.API_URL.replace(/\/$/, '')}/api/v1/tickets`;
  constructor(private http: HttpClient) {}
  options() { return this.http.get<TicketOptions>(`${this.base}/opciones`); }
  list(page: number, size: number) { return this.http.get<Ticket[]>(this.base, { params: new HttpParams().set('page', page).set('size', size) }); }
  get(id: number) { return this.http.get<Ticket>(`${this.base}/${id}`); }
  create(body: TicketCreate, key: string) { return this.http.post<Ticket>(this.base, body, { headers: { 'Idempotency-Key': key } }); }
  history(id: number, page: number, size: number) { return this.http.get<TicketEvent[]>(`${this.base}/${id}/historial`, { params: new HttpParams().set('page', page).set('size', size) }); }
  assign(id: number, version: number, responsableUsuarioId: number, motivo: string) {
    return this.http.post<Ticket>(`${this.base}/${id}/asignaciones`, { version, responsableUsuarioId, motivo });
  }
  transition(id: number, version: number, estado: TicketState, motivo: string, solucion: string | null) {
    return this.http.post<Ticket>(`${this.base}/${id}/transiciones`, { version, estado, motivo, solucion });
  }
}
export const STATE_LABELS: Record<TicketState, string> = {
  PENDIENTE_ASIGNACION: 'Pendiente de asignación', ASIGNADO: 'Asignado', EN_ATENCION: 'En atención',
  EN_ESPERA: 'En espera', RESUELTO: 'Resuelto', CERRADO: 'Cerrado', CANCELADO: 'Cancelado', NO_PROCEDE: 'No procede'
};
export function nextStates(state: TicketState): TicketState[] {
  const transitions: Record<TicketState, TicketState[]> = {
    PENDIENTE_ASIGNACION: ['CANCELADO', 'NO_PROCEDE'], ASIGNADO: ['EN_ATENCION', 'CANCELADO', 'NO_PROCEDE'],
    EN_ATENCION: ['EN_ESPERA', 'RESUELTO', 'CANCELADO', 'NO_PROCEDE'], EN_ESPERA: ['EN_ATENCION', 'RESUELTO'],
    RESUELTO: ['CERRADO', 'EN_ATENCION'], CERRADO: ['EN_ATENCION'], CANCELADO: [], NO_PROCEDE: []
  };
  return transitions[state] || [];
}
export function ticketError(error: any): string {
  if (error?.status === 401) return 'La sesión expiró. Inicie sesión nuevamente.';
  if (error?.status === 403) return 'Su usuario no tiene permiso para esta operación de tickets.';
  if (error?.status === 404) return 'El recurso no está disponible. Verifique el acceso y que el backend de tickets está habilitado.';
  if (error?.status === 409) return 'El ticket cambió o la solicitud está en conflicto. Actualice los datos antes de continuar.';
  const fields = error?.error?.fieldErrors;
  if (Array.isArray(fields) && fields.length) return fields.map((f: any) => `${f.field}: ${f.message}`).join('. ');
  return error?.error?.message || 'No se pudo completar la operación. Intente nuevamente.';
}
