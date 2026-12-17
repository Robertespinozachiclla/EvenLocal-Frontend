import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ServicioControllerService } from '../../../openapi/client';
import { RequestServicio, ResponseServicio } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ServiciosApi {
  constructor(private readonly services: ServicioControllerService) {}

  listarServiciosPublicos(): Observable<ResponseServicio[]> {
    return this.services.listPublicServices();
  }

  registrarServicioAdmin(body: RequestServicio): Observable<ResponseServicio> {
    return this.services.registerServiceAdmin({ requestServicio: body });
  }

  actualizarServicioAdmin(idServicio: string, body: RequestServicio): Observable<ResponseServicio> {
    return this.services.updateServiceAdmin({
      idServicio,
      requestServicio: body
    });
  }
}
