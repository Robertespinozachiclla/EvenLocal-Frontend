import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, interval, Subscription } from 'rxjs';
import { RequestSolicitudPropietario, ResponseSolicitudPropietario } from '../../../../openapi/client';
import { SolicitudesPropietarioApi } from '../../../api/modulos/solicitudes-propietario.api';
import { AuthService } from '../../../security/auth.service';

@Component({
  selector: 'app-owner-application-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './owner-application.page.html',
  styles: ['.application-page { width: min(760px, calc(100% - 32px)); margin: 32px auto 64px; }']
})
export class OwnerApplicationPage implements OnInit, OnDestroy {
  solicitud: ResponseSolicitudPropietario | null = null;
  form: RequestSolicitudPropietario = {
    razonSocial: '', ruc: '', direccionFiscal: '', representante: '', correoContacto: '', telefonoContacto: ''
  };
  loaded = false;
  loading = false;
  sending = false;
  refreshing = false;
  error = '';
  private readonly subscriptions = new Subscription();

  constructor(public readonly auth: AuthService, private readonly api: SolicitudesPropietarioApi) {}

  ngOnInit(): void {
    if (!this.auth.isCliente) return;
    this.load();
    this.subscriptions.add(interval(15000).subscribe(() => {
      if (this.solicitud?.estado === 'PENDIENTE' && !this.loading) this.load();
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  load(): void {
    if (this.loading) return;
    this.loading = true;
    this.error = '';
    this.subscriptions.add(this.api.consultar().pipe(finalize(() => this.loading = false)).subscribe({
      next: (solicitud) => {
        this.loaded = true;
        const anterior = this.solicitud?.estado;
        this.solicitud = solicitud;
        if (solicitud?.estado === 'RECHAZADA' && anterior !== 'RECHAZADA') {
          const { razonSocial, ruc, direccionFiscal, representante, correoContacto, telefonoContacto } = solicitud;
          this.form = { razonSocial, ruc, direccionFiscal, representante, correoContacto, telefonoContacto };
        }
        if (solicitud?.estado === 'APROBADA') this.refreshRole();
      },
      error: () => this.error = 'No se pudo consultar tu solicitud. Inténtalo de nuevo.'
    }));
  }

  send(): void {
    if (this.sending || !this.loaded || (this.solicitud && this.solicitud.estado !== 'RECHAZADA')) return;
    const datos = {
      razonSocial: this.form.razonSocial.trim(), ruc: this.form.ruc.trim(),
      direccionFiscal: this.form.direccionFiscal.trim(), representante: this.form.representante.trim(),
      correoContacto: this.form.correoContacto.trim(), telefonoContacto: this.form.telefonoContacto.trim()
    };
    if (Object.values(datos).some((value) => !value) || !/^\d{11}$/.test(datos.ruc)) {
      this.error = 'Completa todos los datos de la empresa e ingresa un RUC de 11 dígitos.';
      return;
    }
    this.error = '';
    this.sending = true;
    this.subscriptions.add(this.api.enviar(datos).pipe(finalize(() => this.sending = false)).subscribe({
      next: (solicitud) => this.solicitud = solicitud,
      error: (error: { status?: number; messages?: string[] }) => {
        if (error?.status === 409) {
          this.load();
        } else {
          this.error = error?.messages?.join(' ') || 'No se pudo enviar la solicitud.';
        }
      }
    }));
  }

  refreshRole(): void {
    if (this.refreshing || this.auth.isPropietario) return;
    this.refreshing = true;
    this.error = '';
    this.subscriptions.add(this.auth.refreshProfile().pipe(finalize(() => this.refreshing = false)).subscribe({
      error: () => this.error = 'La solicitud está aprobada. Vuelve a actualizar el perfil para abrir Mis locales.'
    }));
  }
}
