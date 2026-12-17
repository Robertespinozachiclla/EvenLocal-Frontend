import { Component, OnDestroy, OnInit, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, Subscription } from 'rxjs';
import { PagosApi } from '../../../api/modulos/pagos.api';
import { ResponsePago, ResponseReserva } from '../../../api/models/models';
import { reservationWhatsApp } from '../../../api/reservation-whatsapp';

@Component({
  selector: 'app-reservation-payment',
  imports: [FormsModule],
  template: `
    <section class="panel-card" aria-label="Pago de la reserva">
      <h3>Pago por transferencia</h3>
      @if (loading) { <p role="status">Consultando pagos…</p> }
      @if (error) { <p class="panel-notice panel-notice--error" role="alert">{{ error }}</p> }
      @if (notice) { <p class="panel-notice panel-notice--success" role="status">{{ notice }}</p> }
      @if (failed) { <button type="button" class="panel-button" (click)="load()">Volver a intentar</button> }
      @for (pago of pagos; track pago.idPago) {
        <p>{{ pago.estado }} · S/ {{ pago.monto }} @if (pago.referenciaTransaccion) { · Ref. {{ pago.referenciaTransaccion }} }</p>
      }
      @if (canReport) {
        <p>Coordina los datos de transferencia con el propietario. Después registra el número de operación para que el administrador verifique el pago.</p>
        @if (whatsappLink(reserva()); as enlace) {
          <a [href]="enlace" target="_blank" rel="noopener noreferrer">Pedir datos por WhatsApp</a>
        }
        <form class="panel-form-grid" (ngSubmit)="report()">
          <label class="panel-field">Número de operación
            <input name="referencia" maxlength="100" [(ngModel)]="reference" required />
          </label>
          <div class="panel-actions">
            <button class="panel-button panel-button--primary" type="submit" [disabled]="saving || !reference.trim()">
              {{ saving ? 'Enviando…' : 'Reportar transferencia' }}
            </button>
          </div>
        </form>
      } @else if (loaded && !pagos.length && reserva().estado === 'PENDIENTE') {
        <p class="panel-muted">Podrás reportar el pago cuando el propietario acepte la reserva.</p>
      } @else if (loaded && !pagos.length) {
        <p class="panel-muted">No hay pagos registrados.</p>
      }
    </section>
  `
})
export class ReservationPaymentComponent implements OnInit, OnDestroy {
  readonly reserva = input.required<ResponseReserva>();
  readonly whatsappLink = reservationWhatsApp;
  pagos: ResponsePago[] = [];
  reference = '';
  error = '';
  notice = '';
  loading = false;
  loaded = false;
  failed = false;
  saving = false;
  private readonly subs = new Subscription();

  constructor(private readonly api: PagosApi) {}

  ngOnInit(): void { this.load(); }
  ngOnDestroy(): void { this.subs.unsubscribe(); }

  get canReport(): boolean {
    return this.loaded && this.reserva().estado === 'ACEPTADA'
      && !this.pagos.some(pago => pago.estado === 'PENDIENTE' || pago.estado === 'APROBADO');
  }

  load(): void {
    this.loading = true;
    this.failed = false;
    this.error = '';
    this.subs.add(this.api.listarPagosPorReserva(this.reserva().idReserva).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: pagos => { this.pagos = pagos; this.loaded = true; },
      error: () => { this.loaded = false; this.failed = true; this.error = 'No se pudieron consultar los pagos.'; }
    }));
  }

  report(): void {
    const referenciaTransaccion = this.reference.trim();
    if (!this.canReport || this.saving || !referenciaTransaccion) return;
    this.saving = true;
    this.error = '';
    this.subs.add(this.api.registrarPago({ idReserva: this.reserva().idReserva, metodo: 'TRANSFERENCIA', referenciaTransaccion })
      .pipe(finalize(() => this.saving = false)).subscribe({
        next: pago => {
          this.pagos = [...this.pagos, pago];
          this.reference = '';
          this.notice = 'Transferencia reportada. Está pendiente de verificación.';
        },
        error: (error: { messages?: string[] }) => {
          this.error = error?.messages?.join(' ') || 'No se pudo reportar la transferencia.';
        }
      }));
  }
}
