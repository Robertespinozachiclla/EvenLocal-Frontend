import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HorarioOcupado, LocalControllerService, LocalPopular } from '../../../openapi/client';
import { FiltroBusquedaLocal, RequestLocal, ResponseLocal } from '../models/models';

@Injectable({ providedIn: 'root' })
export class LocalesApi {
  constructor(private readonly locals: LocalControllerService) {}

  buscarLocalesPublicos(filtro: FiltroBusquedaLocal = {}): Observable<ResponseLocal[]> {
    return this.locals.searchPublicLocals({
      texto: filtro.texto,
      ciudad: filtro.ciudad,
      distrito: filtro.distrito,
      personas: filtro.personas,
      precioMaximo: filtro.precioMaximo == null
        ? undefined
        : Number(filtro.precioMaximo)
    });
  }

  obtenerLocalPublico(idLocal: string): Observable<ResponseLocal> {
    return this.locals.getPublicLocal({ idLocal });
  }

  listarMasReservados(): Observable<LocalPopular[]> {
    return this.locals.listMostBookedLocals();
  }

  consultarDisponibilidad(idLocal: string, desde: string, hasta: string): Observable<HorarioOcupado[]> {
    return this.locals.getPublicAvailability({ idLocal, desde, hasta });
  }

  publicarLocal(body: RequestLocal): Observable<ResponseLocal> {
    return this.locals.publishLocal({ requestLocal: { ...body, precioPorHora: Number(body.precioPorHora) } });
  }

  listarLocalesPropietario(): Observable<ResponseLocal[]> {
    return this.locals.listOwnerLocals();
  }

  actualizarLocalPropietario(idLocal: string, body: RequestLocal): Observable<ResponseLocal> {
    return this.locals.updateOwnerLocal({ idLocal, requestLocal: { ...body, precioPorHora: Number(body.precioPorHora) } });
  }

  pausarLocalPropietario(idLocal: string): Observable<ResponseLocal> {
    return this.locals.pauseOwnerLocal({ idLocal });
  }

  reactivarLocalPropietario(idLocal: string): Observable<ResponseLocal> {
    return this.locals.reactivateOwnerLocal({ idLocal });
  }

  listarLocalesPendientesAdmin(): Observable<ResponseLocal[]> {
    return this.locals.listPendingLocals();
  }

  aprobarLocalAdmin(idLocal: string): Observable<ResponseLocal> {
    return this.locals.approveLocalAdmin({ idLocal });
  }

  rechazarLocalAdmin(idLocal: string, motivo: string): Observable<ResponseLocal> {
    return this.locals.rejectLocalAdmin({ idLocal, motivo });
  }
}
