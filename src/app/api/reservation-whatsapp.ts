import { ResponseReserva } from './models/models';

export function reservationWhatsApp(reserva: ResponseReserva): string | null {
  const numero = reserva.whatsappPropietario;
  if (!numero || !/^[1-9][0-9]{7,14}$/.test(numero)) return null;
  const local = reserva.nombreLocal ?? 'tu local';
  const fecha = reserva.fechaInicio.slice(0, 16).replace('T', ' ');
  const texto = `Hola, quisiera coordinar la reserva de ${local} del ${fecha} (hora de Lima). Mi código de EvenLoc es ${reserva.idReserva}.`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
