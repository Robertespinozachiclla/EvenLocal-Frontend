import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { RequestSolicitudPropietario, ResponseSolicitudPropietario, SolicitudPropietarioControllerService } from '../../../openapi/client';

@Injectable({ providedIn: 'root' })
export class SolicitudesPropietarioApi {
  constructor(private readonly solicitudes: SolicitudPropietarioControllerService) {}

  consultar(): Observable<ResponseSolicitudPropietario | null> {
    return this.solicitudes.getOwnerApplication();
  }

  enviar(datos: RequestSolicitudPropietario): Observable<ResponseSolicitudPropietario> {
    return this.solicitudes.requestOwnerAccess({ requestSolicitudPropietario: datos });
  }

  pendientes(): Observable<ResponseSolicitudPropietario[]> {
    return this.solicitudes.listOwnerApplications();
  }

  revisar(solicitud: ResponseSolicitudPropietario, aprobar: boolean, motivo?: string): Observable<ResponseSolicitudPropietario> {
    return this.solicitudes.reviewOwnerApplication({ idUsuario: solicitud.idUsuario,
      requestRevisionPropietario: { aprobar, fechaEnvio: solicitud.fechaEnvio, motivo } });
  }
}
