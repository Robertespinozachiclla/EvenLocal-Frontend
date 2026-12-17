import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ResenaControllerService } from '../../../openapi/client';
import { RequestResena, ResponseResena } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ResenasApi {
  constructor(private readonly reviews: ResenaControllerService) {}

  listarResenasPorLocal(idLocal: string): Observable<ResponseResena[]> {
    return this.reviews.listLocalReviews({ idLocal });
  }

  registrarResena(body: RequestResena): Observable<ResponseResena> {
    return this.reviews.createReview({ requestResena: body });
  }

  responderResenaPropietario(idResena: string, respuesta: string): Observable<ResponseResena> {
    return this.reviews.replyToReview({ idResena, respuesta });
  }

  cambiarVisibilidadResenaAdmin(idResena: string, visible: boolean): Observable<ResponseResena> {
    return this.reviews.setReviewVisibilityAdmin({ idResena, visible });
  }
}
