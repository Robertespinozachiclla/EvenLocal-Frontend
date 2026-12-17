import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize, Subscription } from 'rxjs';
import { LocalesApi } from '../../../api/modulos/locales.api';
import { ReservasApi } from '../../../api/modulos/reservas.api';
import { ResponseLocal, ResponseReserva } from '../../../api/models/models';

@Component({
  selector: 'app-owner-reservations-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './owner-reservations.page.html',
  styleUrl: './owner-reservations.page.css'
})
export class OwnerReservationsPage implements OnInit, OnDestroy {
  reservations: ResponseReserva[] = [];
  localNames: Record<string, string> = {};
  loading = false;
  processingId = '';
  errorMessage = '';
  localErrorMessage = '';
  successMessage = '';

  private readonly subscriptions = new Subscription();

  constructor(
    private readonly localesApi: LocalesApi,
    private readonly reservasApi: ReservasApi
  ) {}

  ngOnInit(): void {
    this.loadLocals();
    this.loadReservations();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  get pendingCount(): number {
    return this.reservations.filter((reservation) => reservation.estado === 'PENDIENTE').length;
  }

  getLocalName(idLocal: string): string {
    return this.localNames[idLocal] ?? `Local ${idLocal.slice(0, 8)}`;
  }

  canReview(reservation: ResponseReserva): boolean {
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
    return reservation.estado === 'PENDIENTE' && reservation.fechaExpiracion > limaNow;
  }

  accept(reservation: ResponseReserva): void {
    this.updateReservation(reservation, 'accept');
  }

  reject(reservation: ResponseReserva): void {
    this.updateReservation(reservation, 'reject');
  }

  private loadLocals(): void {
    this.subscriptions.add(
      this.localesApi.listarLocalesPropietario().subscribe({
        next: (locals: ResponseLocal[]) => {
          this.localNames = Object.fromEntries(locals.map((local) => [local.idLocal, local.nombre]));
        },
        error: () => this.localErrorMessage = 'No se pudieron cargar los nombres de tus locales.'
      })
    );
  }

  private loadReservations(): void {
    this.loading = true;
    this.errorMessage = '';
    this.subscriptions.add(
      this.reservasApi.listarReservasPropietario().pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (reservations) => {
          this.reservations = [...reservations].sort((a, b) =>
            a.fechaInicio.localeCompare(b.fechaInicio)
          );
        },
        error: () => this.errorMessage = 'No se pudieron cargar las reservas recibidas.'
      })
    );
  }

  private updateReservation(reservation: ResponseReserva, action: 'accept' | 'reject'): void {
    this.processingId = reservation.idReserva;
    this.errorMessage = '';
    this.successMessage = '';
    const request = action === 'accept'
      ? this.reservasApi.aceptarReservaPropietario(reservation.idReserva)
      : this.reservasApi.rechazarReservaPropietario(reservation.idReserva);

    this.subscriptions.add(
      request.pipe(finalize(() => this.processingId = '')).subscribe({
        next: () => {
          this.successMessage = action === 'accept'
            ? 'La solicitud de reserva fue aceptada.'
            : 'La solicitud de reserva fue rechazada.';
          this.loadReservations();
        },
        error: () => this.errorMessage = 'No se pudo actualizar la reserva. Puede haber expirado o haber sido revisada desde otra sesión.'
      })
    );
  }
}
