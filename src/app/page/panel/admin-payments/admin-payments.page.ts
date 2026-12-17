import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize, Subscription } from 'rxjs';
import { PagosApi } from '../../../api/modulos/pagos.api';
import { ResponsePago } from '../../../api/models/models';

@Component({
  selector: 'app-admin-payments-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-payments.page.html',
  styleUrl: './admin-payments.page.css'
})
export class AdminPaymentsPage implements OnInit, OnDestroy {
  payments: ResponsePago[] = [];
  loading = false;
  processingId = '';
  errorMessage = '';
  successMessage = '';

  private readonly subscriptions = new Subscription();

  constructor(private readonly pagosApi: PagosApi) {}

  ngOnInit(): void {
    this.loadPendingPayments();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadPendingPayments(): void {
    this.loading = true;
    this.errorMessage = '';
    this.subscriptions.add(
      this.pagosApi.listarPagosPendientesAdmin().pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (payments) => this.payments = payments,
        error: () => this.errorMessage = 'No se pudieron cargar los pagos pendientes.'
      })
    );
  }

  review(payment: ResponsePago, action: 'approve' | 'reject'): void {
    this.processingId = payment.idPago;
    this.errorMessage = '';
    this.successMessage = '';
    const request = action === 'approve'
      ? this.pagosApi.aprobarPagoAdmin(payment.idPago)
      : this.pagosApi.rechazarPagoAdmin(payment.idPago);

    this.subscriptions.add(
      request.pipe(finalize(() => this.processingId = '')).subscribe({
        next: () => {
          this.successMessage = action === 'approve'
            ? 'Pago aprobado; la reserva quedó confirmada.'
            : 'Pago rechazado; el cliente podrá volver a intentarlo.';
          this.loadPendingPayments();
        },
        error: () => this.errorMessage = 'No se pudo actualizar el pago. Puede haber sido revisado desde otra sesión.'
      })
    );
  }
}
