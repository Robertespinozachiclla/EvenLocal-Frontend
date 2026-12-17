import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ReservaControllerService } from '../../../openapi/client';
import { RequestReserva, ResponseReserva } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ReservasApi {
  constructor(private readonly reservations: ReservaControllerService) {}

  crearReserva(body: RequestReserva): Observable<ResponseReserva> {
    return this.reservations.createReservation({ requestReserva: body });
  }

  listarMisReservas(): Observable<ResponseReserva[]> {
    return this.reservations.listMyReservations();
  }

  cancelarReserva(idReserva: string): Observable<ResponseReserva> {
    return this.reservations.cancelReservation({ idReserva });
  }

  listarReservasPropietario(): Observable<ResponseReserva[]> {
    return this.reservations.listOwnerReservations();
  }

  aceptarReservaPropietario(idReserva: string): Observable<ResponseReserva> {
    return this.reservations.acceptReservationOwner({ idReserva });
  }

  rechazarReservaPropietario(idReserva: string): Observable<ResponseReserva> {
    return this.reservations.rejectReservationOwner({ idReserva });
  }
}
