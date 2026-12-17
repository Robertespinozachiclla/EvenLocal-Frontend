import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, interval, Subscription } from 'rxjs';
import { ResponseSolicitudPropietario } from '../../../../openapi/client';
import { SolicitudesPropietarioApi } from '../../../api/modulos/solicitudes-propietario.api';

@Component({
  selector: 'app-admin-owner-applications-page',
  imports: [FormsModule, DatePipe],
  templateUrl: './admin-owner-applications.page.html',
  styles: [
    '.empresa-datos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 205px), 1fr)); gap: 10px 18px; }',
    '.empresa-datos > div { min-width: 0; }',
    '.empresa-datos dt { color: #456067; font-size: .83rem; font-weight: 700; }',
    '.empresa-datos dd { margin: 4px 0 0; overflow-wrap: anywhere; }'
  ]
})
export class AdminOwnerApplicationsPage implements OnInit, OnDestroy {
  solicitudes: ResponseSolicitudPropietario[] = [];
  motivos: Record<string, string> = {};
  loading = false;
  loaded = false;
  processing = '';
  listError = '';
  error = '';
  message = '';
  private readonly subscriptions = new Subscription();

  constructor(private readonly api: SolicitudesPropietarioApi) {}

  ngOnInit(): void {
    this.load();
    this.subscriptions.add(interval(15000).subscribe(() => {
      if (!this.processing) this.load();
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  load(): void {
    if (this.loading) return;
    this.loading = true;
    this.subscriptions.add(this.api.pendientes().pipe(finalize(() => this.loading = false)).subscribe({
      next: (solicitudes) => {
        for (const anterior of this.solicitudes) {
          if (!solicitudes.some((item) => item.idUsuario === anterior.idUsuario && item.fechaEnvio === anterior.fechaEnvio)) {
            delete this.motivos[anterior.idUsuario];
          }
        }
        this.solicitudes = solicitudes;
        this.loaded = true;
        this.listError = '';
      },
      error: () => this.listError = 'No se pudieron cargar las solicitudes.'
    }));
  }

  review(solicitud: ResponseSolicitudPropietario, aprobar: boolean): void {
    if (this.loading || this.processing) return;
    this.error = '';
    this.message = '';
    const motivo = aprobar ? undefined : this.motivos[solicitud.idUsuario]?.trim();
    if (!aprobar && !motivo) {
      this.error = 'Escribe el motivo del rechazo para que el cliente pueda corregir la solicitud.';
      return;
    }
    this.processing = solicitud.idUsuario;
    this.subscriptions.add(this.api.revisar(solicitud, aprobar, motivo).pipe(
      finalize(() => this.processing = '')
    ).subscribe({
      next: () => {
        this.solicitudes = this.solicitudes.filter((item) => item.idUsuario !== solicitud.idUsuario);
        delete this.motivos[solicitud.idUsuario];
        this.message = aprobar
          ? 'Solicitud aprobada. La cuenta ya puede publicar locales.'
          : 'Solicitud rechazada. El cliente puede ver el motivo.';
      },
      error: (error: { status?: number; messages?: string[] }) => {
        this.error = error?.messages?.join(' ') || 'No se pudo revisar la solicitud.';
        if (error?.status === 409) this.load();
      }
    }));
  }
}
