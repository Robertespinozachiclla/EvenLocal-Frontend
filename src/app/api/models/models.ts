export type EnumEstadoLocal = 'PENDIENTE' | 'ACTIVO' | 'INACTIVO' | 'RECHAZADO';

export type EnumEstadoPago = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'REEMBOLSADO';

export type EnumEstadoReserva =
  | 'PENDIENTE'
  | 'ACEPTADA'
  | 'CONFIRMADA'
  | 'COMPLETADA'
  | 'RECHAZADA'
  | 'EXPIRADA'
  | 'CANCELADA';

export type EnumMetodoPago = 'TRANSFERENCIA' | 'EFECTIVO' | 'TARJETA';

export type EnumPoliticaCancelacion = 'FLEXIBLE' | 'MODERADA' | 'ESTRICTA';

export type EnumRole = 'CLIENTE' | 'PROPIETARIO' | 'ADMINISTRADOR';

export type EnumTipoReserva = 'POR_HORA' | 'POR_DIA' | 'INMEDIATA' | 'TODOS';

export interface ResponseGeneric {
  type: string;
  status: string;
  listMessage: string[];
}

export interface RequestLogin {
  correo: string;
  contrasena: string;
}

export interface RequestUsuario {
  nombre: string;
  apellido: string;
  correo: string;
  contrasena: string;
  telefono?: string | null;
}

export interface ResponseUsuario {
  idUsuario: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono?: string | null;
  rol: EnumRole | string;
  activo: boolean;
}

export interface ResponseLogin {
  token: string;
  usuario: ResponseUsuario;
}

export type CategoriaServicio = 'CATERING' | 'BARRA' | 'COMPLEMENTO' | 'GENERAL';
export type UnidadCobroServicio = 'POR_RESERVA' | 'POR_PERSONA';

export interface ConfiguracionServicioLocal {
  idServicio: string;
  nombre?: string | null;
  descripcion?: string | null;
  precioAdicional: number;
  unidadCobro: UnidadCobroServicio;
}

export interface ServicioReservado {
  idServicio: string;
  nombre: string;
  unidadCobro: UnidadCobroServicio;
  precioUnitario: number;
  subtotal: number;
}

export interface SeccionServicio {
  titulo: string;
  detalle: string;
}

export interface BotellaServicio {
  nombre: string;
  precio?: number | null;
}

export interface FichaServicio {
  categoria: CategoriaServicio;
  precioPorPersona?: number | null;
  duracionHoras?: number | null;
  secciones?: SeccionServicio[] | null;
  botellas?: BotellaServicio[] | null;
}

export interface RequestServicio {
  nombre: string;
  descripcion?: string | null;
  ficha?: FichaServicio;
}

export interface ResponseServicio {
  idServicio: string;
  nombre: string;
  descripcion?: string | null;
  ficha?: FichaServicio | null;
  precioAdicional?: number | null;
  unidadCobro?: UnidadCobroServicio | null;
}

export interface RequestImagenLocal {
  idLocal: string;
  urlImagen: string;
  orden?: number | null;
}

export interface ResponseImagenLocal {
  idImagenLocal: string;
  idLocal: string;
  urlImagen: string;
  orden: number;
}

export interface RequestLocal {
  nombre: string;
  descripcion?: string | null;
  direccion: string;
  whatsappReservas?: string | null;
  distrito: string;
  ciudad: string;
  latitud?: number | null;
  longitud?: number | null;
  capacidad: number;
  precioPorHora: number | string;
  tipoReserva: EnumTipoReserva | string;
  politicaCancelacion: EnumPoliticaCancelacion | string;
  idServicios?: string[] | null;
  serviciosConfigurados?: ConfiguracionServicioLocal[] | null;
}

export interface ResponseLocal {
  idLocal: string;
  idUsuario: string;
  nombre: string;
  descripcion?: string | null;
  direccion: string;
  whatsappReservas?: string | null;
  distrito: string;
  ciudad: string;
  latitud?: number | null;
  longitud?: number | null;
  capacidad: number;
  precioPorHora: number | string;
  tipoReserva: EnumTipoReserva | string;
  politicaCancelacion: EnumPoliticaCancelacion | string;
  motivoRechazo?: string | null;
  estado: EnumEstadoLocal | string;
  servicios?: ResponseServicio[];
  imagenes?: ResponseImagenLocal[];
}

export interface RequestBloqueoHorario {
  idLocal: string;
  fechaInicio: string;
  fechaFin: string;
  motivo?: string | null;
}

export interface ResponseBloqueoHorario {
  idBloqueoHorario: string;
  idLocal: string;
  fechaInicio: string;
  fechaFin: string;
  motivo?: string | null;
}

export interface RequestReserva {
  idLocal: string;
  fechaInicio: string;
  fechaFin: string;
  cantidadPersonas: number;
  idServicios?: string[] | null;
  montoEsperado?: number | null;
}

export interface ResponseReserva {
  idReserva: string;
  idUsuario: string;
  idLocal: string;
  nombreLocal?: string | null;
  whatsappPropietario?: string | null;
  fechaInicio: string;
  fechaFin: string;
  cantidadPersonas: number;
  precioPorHora: number | string;
  montoTotal: number | string;
  serviciosReservados?: ServicioReservado[] | null;
  fechaExpiracion: string;
  estado: EnumEstadoReserva | string;
}

export interface RequestPago {
  idReserva: string;
  metodo: EnumMetodoPago | string;
  referenciaTransaccion?: string | null;
}

export interface ResponsePago {
  idPago: string;
  idReserva: string;
  monto: number | string;
  metodo: EnumMetodoPago | string;
  referenciaTransaccion?: string | null;
  fechaPago?: string | null;
  estado: EnumEstadoPago | string;
}

export interface RequestResena {
  idReserva: string;
  calificacion: number;
  comentario?: string | null;
}

export interface ResponseResena {
  idResena: string;
  idReserva: string;
  calificacion: number;
  comentario?: string | null;
  respuesta?: string | null;
  visible: boolean;
}

export interface FiltroBusquedaLocal {
  texto?: string;
  ciudad?: string;
  distrito?: string;
  personas?: number;
  precioMaximo?: number;
}
