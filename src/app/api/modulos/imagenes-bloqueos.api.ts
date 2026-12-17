import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ImagenLocalControllerService, BloqueoHorarioControllerService } from '../../../openapi/client';
import { RequestBloqueoHorario, RequestImagenLocal, ResponseBloqueoHorario, ResponseImagenLocal } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ImagenesBloqueosApi {
  constructor(
    private readonly images: ImagenLocalControllerService,
    private readonly scheduleBlocks: BloqueoHorarioControllerService
  ) {}

  agregarImagenLocal(body: RequestImagenLocal): Observable<ResponseImagenLocal> {
    return this.images.addLocalImage({ requestImagenLocal: body });
  }

  subirFotos(idLocal: string, archivos: File[]): Observable<ResponseImagenLocal[]> {
    return this.images.uploadLocalImages({ idLocal, archivos });
  }

  eliminarImagenLocal(idImagenLocal: string): Observable<void> {
    return this.images.deleteLocalImage({ idImagenLocal });
  }

  registrarBloqueoHorario(body: RequestBloqueoHorario): Observable<ResponseBloqueoHorario> {
    return this.scheduleBlocks.createScheduleBlock({
      requestBloqueoHorario: body
    });
  }

  listarBloqueosPorLocal(idLocal: string): Observable<ResponseBloqueoHorario[]> {
    return this.scheduleBlocks.listScheduleBlocks({ idLocal });
  }

  eliminarBloqueoHorario(idBloqueoHorario: string): Observable<void> {
    return this.scheduleBlocks.deleteScheduleBlock({ idBloqueoHorario });
  }
}
