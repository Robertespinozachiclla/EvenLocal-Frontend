import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PagoControllerService } from '../../../openapi/client';
import { RequestPago, ResponsePago } from '../models/models';

@Injectable({ providedIn: 'root' })
export class PagosApi {
  constructor(private readonly payments: PagoControllerService) {}

  registrarPago(body: RequestPago): Observable<ResponsePago> {
    return this.payments.registerPayment({ requestPago: body });
  }

  listarPagosPorReserva(idReserva: string): Observable<ResponsePago[]> {
    return this.payments.listPaymentsForReservation({ idReserva });
  }

  listarPagosPendientesAdmin(): Observable<ResponsePago[]> {
    return this.payments.listPendingPayments();
  }

  aprobarPagoAdmin(idPago: string): Observable<ResponsePago> {
    return this.payments.approvePaymentAdmin({ idPago });
  }

  rechazarPagoAdmin(idPago: string): Observable<ResponsePago> {
    return this.payments.rejectPaymentAdmin({ idPago });
  }
}
