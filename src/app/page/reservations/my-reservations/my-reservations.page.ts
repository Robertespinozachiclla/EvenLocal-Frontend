import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { ReservasApi } from '../../../api/modulos/reservas.api';
import { ResponseReserva } from '../../../api/models/models';
import { reservationWhatsApp } from '../../../api/reservation-whatsapp';
import { ReservationPaymentComponent } from './reservation-payment.component';

interface ApiErrorPayload {
  messages?: string[];
}

@Component({
  selector: 'app-my-reservations-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ReservationPaymentComponent],
  templateUrl: './my-reservations.page.html',
  styleUrl: './my-reservations.page.css'
})
export class MyReservationsPage implements OnInit, OnDestroy {
  readonly whatsappLink = reservationWhatsApp;
  paymentId = '';
  reservations: ResponseReserva[] = [];
  loading = false;
  cancellingId = '';
  errorMessage = '';
  successMessage = '';

  private readonly subscriptions = new Subscription();

  constructor(private readonly reservasApi: ReservasApi) {}

  ngOnInit(): void {
    this.loadReservations();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadReservations(): void {
    this.loading = true;
    this.errorMessage = '';
    this.subscriptions.add(
      this.reservasApi.listarMisReservas().pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (reservations) => {
          this.reservations = [...reservations].sort((a, b) =>
            b.fechaInicio.localeCompare(a.fechaInicio)
          );
        },
        error: (error: ApiErrorPayload) => {
          this.errorMessage = error?.messages?.join(' ')
            || 'No se pudieron cargar tus reservas. Inténtalo nuevamente.';
        }
      })
    );
  }

  canCancel(reservation: ResponseReserva): boolean {
    const limaNow = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }).format(new Date()).replace(' ', 'T');
    return ['PENDIENTE', 'ACEPTADA', 'CONFIRMADA'].includes(reservation.estado)
      && reservation.fechaInicio > limaNow;
  }

  cancel(reservation: ResponseReserva): void {
    this.cancellingId = reservation.idReserva;
    this.errorMessage = '';
    this.successMessage = '';
    this.subscriptions.add(
      this.reservasApi.cancelarReserva(reservation.idReserva).pipe(
        finalize(() => this.cancellingId = '')
      ).subscribe({
        next: (updated) => {
          this.reservations = this.reservations.map((item) =>
            item.idReserva === updated.idReserva ? updated : item
          );
          this.successMessage = 'La reserva se canceló.';
        },
        error: (error: ApiErrorPayload) => {
          this.errorMessage = error?.messages?.join(' ')
            || 'No se pudo cancelar la reserva.';
        }
      })
    );
  }
}
