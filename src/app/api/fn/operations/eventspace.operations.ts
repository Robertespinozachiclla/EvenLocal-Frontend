import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RequestBuilder } from '../../request-builder';
import {
  FiltroBusquedaLocal,
  RequestBloqueoHorario,
  RequestImagenLocal,
  RequestLocal,
  RequestLogin,
  RequestPago,
  RequestResena,
  RequestReserva,
  RequestServicio,
  RequestUsuario,
  ResponseBloqueoHorario,
  ResponseImagenLocal,
  ResponseLocal,
  ResponseLogin,
  ResponsePago,
  ResponseResena,
  ResponseReserva,
  ResponseServicio,
  ResponseUsuario
} from '../../models/models';

function execute<T>(http: HttpClient, built: { method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; url: string; body: unknown }): Observable<T> {
  switch (built.method) {
    case 'GET':
      return http.get<T>(built.url);
    case 'POST':
      return http.post<T>(built.url, built.body);
    case 'PUT':
      return http.put<T>(built.url, built.body);
    case 'PATCH':
      return http.patch<T>(built.url, built.body);
    case 'DELETE':
      return http.delete<T>(built.url);
  }
}

// --- Auth & Usuario ---
export function loginUsuario(http: HttpClient, rootUrl: string, body: RequestLogin): Observable<ResponseLogin> {
  return execute<ResponseLogin>(http, new RequestBuilder(rootUrl, '/usuario/login', 'POST').body(body).build());
}

export function registrarUsuario(http: HttpClient, rootUrl: string, body: RequestUsuario): Observable<ResponseUsuario> {
  return execute<ResponseUsuario>(http, new RequestBuilder(rootUrl, '/usuario/registrar', 'POST').body(body).build());
}

export function obtenerPerfilUsuario(http: HttpClient, rootUrl: string): Observable<ResponseUsuario> {
  return execute<ResponseUsuario>(http, new RequestBuilder(rootUrl, '/usuario/perfil', 'GET').build());
}

// --- Locales ---
export function buscarLocalesPublicos(
  http: HttpClient,
  rootUrl: string,
  filtro: FiltroBusquedaLocal = {}
): Observable<ResponseLocal[]> {
  return execute<ResponseLocal[]>(
    http,
    new RequestBuilder(rootUrl, '/local/publico/buscar', 'GET')
      .queryParam('texto', filtro.texto)
      .queryParam('ciudad', filtro.ciudad)
      .queryParam('distrito', filtro.distrito)
      .queryParam('personas', filtro.personas)
      .queryParam('precioMaximo', filtro.precioMaximo)
      .build()
  );
}

export function obtenerLocalPublico(http: HttpClient, rootUrl: string, idLocal: string): Observable<ResponseLocal> {
  return execute<ResponseLocal>(
    http,
    new RequestBuilder(rootUrl, '/local/publico/{idLocal}', 'GET').pathParam('idLocal', idLocal).build()
  );
}

export function publicarLocal(http: HttpClient, rootUrl: string, body: RequestLocal): Observable<ResponseLocal> {
  return execute<ResponseLocal>(http, new RequestBuilder(rootUrl, '/local/publicar', 'POST').body(body).build());
}

export function listarLocalesPropietario(http: HttpClient, rootUrl: string): Observable<ResponseLocal[]> {
  return execute<ResponseLocal[]>(http, new RequestBuilder(rootUrl, '/propietario/local', 'GET').build());
}

export function actualizarLocalPropietario(
  http: HttpClient,
  rootUrl: string,
  idLocal: string,
  body: RequestLocal
): Observable<ResponseLocal> {
  return execute<ResponseLocal>(
    http,
    new RequestBuilder(rootUrl, '/propietario/local/{idLocal}', 'PUT').pathParam('idLocal', idLocal).body(body).build()
  );
}

export function pausarLocalPropietario(http: HttpClient, rootUrl: string, idLocal: string): Observable<ResponseLocal> {
  return execute<ResponseLocal>(
    http,
    new RequestBuilder(rootUrl, '/propietario/local/{idLocal}/pausar', 'PATCH').pathParam('idLocal', idLocal).build()
  );
}

export function reactivarLocalPropietario(http: HttpClient, rootUrl: string, idLocal: string): Observable<ResponseLocal> {
  return execute<ResponseLocal>(
    http,
    new RequestBuilder(rootUrl, '/propietario/local/{idLocal}/reactivar', 'PATCH').pathParam('idLocal', idLocal).build()
  );
}

export function listarLocalesPendientesAdmin(http: HttpClient, rootUrl: string): Observable<ResponseLocal[]> {
  return execute<ResponseLocal[]>(http, new RequestBuilder(rootUrl, '/admin/local/pendientes', 'GET').build());
}

export function aprobarLocalAdmin(http: HttpClient, rootUrl: string, idLocal: string): Observable<ResponseLocal> {
  return execute<ResponseLocal>(
    http,
    new RequestBuilder(rootUrl, '/admin/local/{idLocal}/aprobar', 'PATCH').pathParam('idLocal', idLocal).build()
  );
}

export function rechazarLocalAdmin(
  http: HttpClient,
  rootUrl: string,
  idLocal: string,
  motivo: string
): Observable<ResponseLocal> {
  return execute<ResponseLocal>(
    http,
    new RequestBuilder(rootUrl, '/admin/local/{idLocal}/rechazar', 'PATCH')
      .pathParam('idLocal', idLocal)
      .queryParam('motivo', motivo)
      .build()
  );
}

// --- Imágenes de Local ---
export function agregarImagenLocal(
  http: HttpClient,
  rootUrl: string,
  body: RequestImagenLocal
): Observable<ResponseImagenLocal> {
  return execute<ResponseImagenLocal>(
    http,
    new RequestBuilder(rootUrl, '/propietario/imagen', 'POST').body(body).build()
  );
}

export function eliminarImagenLocal(http: HttpClient, rootUrl: string, idImagenLocal: string): Observable<void> {
  return execute<void>(
    http,
    new RequestBuilder(rootUrl, '/propietario/imagen/{idImagenLocal}', 'DELETE')
      .pathParam('idImagenLocal', idImagenLocal)
      .build()
  );
}

// --- Bloqueos Horarios ---
export function registrarBloqueoHorario(
  http: HttpClient,
  rootUrl: string,
  body: RequestBloqueoHorario
): Observable<ResponseBloqueoHorario> {
  return execute<ResponseBloqueoHorario>(
    http,
    new RequestBuilder(rootUrl, '/propietario/bloqueo', 'POST').body(body).build()
  );
}

export function listarBloqueosPorLocal(
  http: HttpClient,
  rootUrl: string,
  idLocal: string
): Observable<ResponseBloqueoHorario[]> {
  return execute<ResponseBloqueoHorario[]>(
    http,
    new RequestBuilder(rootUrl, '/propietario/bloqueo/local/{idLocal}', 'GET').pathParam('idLocal', idLocal).build()
  );
}

export function eliminarBloqueoHorario(
  http: HttpClient,
  rootUrl: string,
  idBloqueoHorario: string
): Observable<void> {
  return execute<void>(
    http,
    new RequestBuilder(rootUrl, '/propietario/bloqueo/{idBloqueoHorario}', 'DELETE')
      .pathParam('idBloqueoHorario', idBloqueoHorario)
      .build()
  );
}

// --- Servicios ---
export function listarServiciosPublicos(http: HttpClient, rootUrl: string): Observable<ResponseServicio[]> {
  return execute<ResponseServicio[]>(http, new RequestBuilder(rootUrl, '/servicio/publico/listar', 'GET').build());
}

export function registrarServicioAdmin(
  http: HttpClient,
  rootUrl: string,
  body: RequestServicio
): Observable<ResponseServicio> {
  return execute<ResponseServicio>(
    http,
    new RequestBuilder(rootUrl, '/admin/servicio', 'POST').body(body).build()
  );
}

export function actualizarServicioAdmin(
  http: HttpClient,
  rootUrl: string,
  idServicio: string,
  body: RequestServicio
): Observable<ResponseServicio> {
  return execute<ResponseServicio>(
    http,
    new RequestBuilder(rootUrl, '/admin/servicio/{idServicio}', 'PUT')
      .pathParam('idServicio', idServicio)
      .body(body)
      .build()
  );
}

// --- Reservas ---
export function crearReserva(http: HttpClient, rootUrl: string, body: RequestReserva): Observable<ResponseReserva> {
  return execute<ResponseReserva>(http, new RequestBuilder(rootUrl, '/reserva', 'POST').body(body).build());
}

export function listarMisReservas(http: HttpClient, rootUrl: string): Observable<ResponseReserva[]> {
  return execute<ResponseReserva[]>(http, new RequestBuilder(rootUrl, '/reserva/mis-reservas', 'GET').build());
}

export function cancelarReserva(http: HttpClient, rootUrl: string, idReserva: string): Observable<ResponseReserva> {
  return execute<ResponseReserva>(
    http,
    new RequestBuilder(rootUrl, '/reserva/{idReserva}/cancelar', 'PATCH').pathParam('idReserva', idReserva).build()
  );
}

export function listarReservasPropietario(http: HttpClient, rootUrl: string): Observable<ResponseReserva[]> {
  return execute<ResponseReserva[]>(http, new RequestBuilder(rootUrl, '/propietario/reserva', 'GET').build());
}

export function aceptarReservaPropietario(
  http: HttpClient,
  rootUrl: string,
  idReserva: string
): Observable<ResponseReserva> {
  return execute<ResponseReserva>(
    http,
    new RequestBuilder(rootUrl, '/propietario/reserva/{idReserva}/aceptar', 'PATCH')
      .pathParam('idReserva', idReserva)
      .build()
  );
}

export function rechazarReservaPropietario(
  http: HttpClient,
  rootUrl: string,
  idReserva: string
): Observable<ResponseReserva> {
  return execute<ResponseReserva>(
    http,
    new RequestBuilder(rootUrl, '/propietario/reserva/{idReserva}/rechazar', 'PATCH')
      .pathParam('idReserva', idReserva)
      .build()
  );
}

// --- Pagos ---
export function registrarPago(http: HttpClient, rootUrl: string, body: RequestPago): Observable<ResponsePago> {
  return execute<ResponsePago>(http, new RequestBuilder(rootUrl, '/pago', 'POST').body(body).build());
}

export function listarPagosPorReserva(http: HttpClient, rootUrl: string, idReserva: string): Observable<ResponsePago[]> {
  return execute<ResponsePago[]>(
    http,
    new RequestBuilder(rootUrl, '/pago/reserva/{idReserva}', 'GET').pathParam('idReserva', idReserva).build()
  );
}

export function listarPagosPendientesAdmin(http: HttpClient, rootUrl: string): Observable<ResponsePago[]> {
  return execute<ResponsePago[]>(http, new RequestBuilder(rootUrl, '/admin/pago/pendientes', 'GET').build());
}

export function aprobarPagoAdmin(http: HttpClient, rootUrl: string, idPago: string): Observable<ResponsePago> {
  return execute<ResponsePago>(
    http,
    new RequestBuilder(rootUrl, '/admin/pago/{idPago}/aprobar', 'PATCH').pathParam('idPago', idPago).build()
  );
}

export function rechazarPagoAdmin(http: HttpClient, rootUrl: string, idPago: string): Observable<ResponsePago> {
  return execute<ResponsePago>(
    http,
    new RequestBuilder(rootUrl, '/admin/pago/{idPago}/rechazar', 'PATCH').pathParam('idPago', idPago).build()
  );
}

// --- Reseñas ---
export function listarResenasPorLocal(http: HttpClient, rootUrl: string, idLocal: string): Observable<ResponseResena[]> {
  return execute<ResponseResena[]>(
    http,
    new RequestBuilder(rootUrl, '/local/publico/{idLocal}/resenas', 'GET').pathParam('idLocal', idLocal).build()
  );
}

export function registrarResena(http: HttpClient, rootUrl: string, body: RequestResena): Observable<ResponseResena> {
  return execute<ResponseResena>(http, new RequestBuilder(rootUrl, '/resena', 'POST').body(body).build());
}

export function responderResenaPropietario(
  http: HttpClient,
  rootUrl: string,
  idResena: string,
  respuesta: string
): Observable<ResponseResena> {
  return execute<ResponseResena>(
    http,
    new RequestBuilder(rootUrl, '/propietario/resena/{idResena}/responder', 'PATCH')
      .pathParam('idResena', idResena)
      .queryParam('respuesta', respuesta)
      .build()
  );
}

export function cambiarVisibilidadResenaAdmin(
  http: HttpClient,
  rootUrl: string,
  idResena: string,
  visible: boolean
): Observable<ResponseResena> {
  return execute<ResponseResena>(
    http,
    new RequestBuilder(rootUrl, '/admin/resena/{idResena}/visibilidad', 'PATCH')
      .pathParam('idResena', idResena)
      .queryParam('visible', visible)
      .build()
  );
}