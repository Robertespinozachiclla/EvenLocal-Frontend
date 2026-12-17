import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, interval, Subscription } from 'rxjs';
import { LocalesApi } from '../../../api/modulos/locales.api';
import { ServiciosApi } from '../../../api/modulos/servicios.api';
import { ImagenesBloqueosApi } from '../../../api/modulos/imagenes-bloqueos.api';
import {
  ConfiguracionServicioLocal,
  RequestBloqueoHorario,
  RequestLocal,
  ResponseBloqueoHorario,
  ResponseImagenLocal,
  ResponseLocal,
  ResponseServicio
} from '../../../api/models/models';
import { PanelPhotoDirective } from '../../../layout/panel-photo.directive';
import { LocalCoordinates, LocationPickerComponent } from './location-picker.component';

interface ApiErrorPayload {
  messages?: string[];
}

type BorradorServicio = Omit<ConfiguracionServicioLocal, 'idServicio' | 'precioAdicional'> & {
  precioAdicional: number | null;
};

@Component({
  selector: 'app-owner-locals-page',
  standalone: true,
  imports: [CommonModule, FormsModule, LocationPickerComponent, PanelPhotoDirective],
  templateUrl: './owner-locals.page.html',
  styleUrl: './owner-locals.page.css'
})
export class OwnerLocalsPage implements OnInit, OnDestroy {
  locales: ResponseLocal[] = [];
  servicios: ResponseServicio[] = [];
  configuracionServicios: Record<string, BorradorServicio> = {};
  bloqueos: ResponseBloqueoHorario[] = [];
  selectedLocalId = '';
  editingId = '';
  formOpen = false;
  loading = false;
  initialLoadComplete = false;
  saving = false;
  blocking = false;
  loadingBlocks = false;
  errorMessage = '';
  actionError = '';
  successMessage = '';
  selectedPhotos: File[] = [];
  uploading = false;
  photoError = '';
  photoStatus = '';
  readonly form: RequestLocal = this.emptyLocalForm();
  blockForm: Omit<RequestBloqueoHorario, 'idLocal'> = {
    fechaInicio: '',
    fechaFin: '',
    motivo: ''
  };

  private readonly subscriptions = new Subscription();

  constructor(
    private readonly localesApi: LocalesApi,
    private readonly serviciosApi: ServiciosApi,
    private readonly imagenesBloqueosApi: ImagenesBloqueosApi
  ) {}

  ngOnInit(): void {
    this.loadLocals();
    this.subscriptions.add(
      interval(15000).subscribe(() => {
        if (!this.loading && !this.saving && !this.uploading) {
          this.loadLocals(this.selectedLocalId, false);
        }
      })
    );
    this.loadServices();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  get selectedLocal(): ResponseLocal | undefined {
    return this.locales.find((local) => local.idLocal === this.selectedLocalId);
  }

  loadLocals(preferredId = this.selectedLocalId, refreshBlocks = true): void {
    this.loading = !this.initialLoadComplete;
    this.errorMessage = '';
    this.subscriptions.add(
      this.localesApi.listarLocalesPropietario().pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (locales) => {
          const previousSelectedId = this.selectedLocalId;
          this.locales = locales;
          this.initialLoadComplete = true;
          this.selectedLocalId = locales.some((local) => local.idLocal === preferredId)
            ? preferredId
            : locales[0]?.idLocal ?? '';
          if (this.selectedLocalId !== previousSelectedId) this.resetPhotoSelection();
          if (this.selectedLocalId && (refreshBlocks || this.selectedLocalId !== previousSelectedId)) {
            this.loadBlocks(this.selectedLocalId);
          } else if (!this.selectedLocalId) {
            this.bloqueos = [];
          }
        },
        error: () => {
          this.initialLoadComplete = true;
          this.errorMessage = 'No se pudieron cargar tus locales. Inténtalo nuevamente.';
        }
      })
    );
  }

  loadServices(): void {
    this.subscriptions.add(
      this.serviciosApi.listarServiciosPublicos().subscribe({
        next: (services) => this.servicios = services,
        error: () => this.actionError = 'No se pudo cargar el catálogo de servicios.'
      })
    );
  }

  selectLocal(local: ResponseLocal): void {
    if (this.uploading || this.selectedLocalId === local.idLocal) return;
    this.resetPhotoSelection();
    this.selectedLocalId = local.idLocal;
    this.actionError = '';
    this.loadBlocks(local.idLocal);
  }

  startNewLocal(): void {
    Object.assign(this.form, this.emptyLocalForm());
    this.configuracionServicios = {};
    this.editingId = '';
    this.formOpen = true;
    this.actionError = '';
    this.successMessage = '';
  }

  editLocal(local: ResponseLocal): void {
    this.configuracionServicios = Object.fromEntries((local.servicios ?? []).map((servicio) => [servicio.idServicio, {
      nombre: servicio.nombre, descripcion: servicio.descripcion ?? '', precioAdicional: servicio.precioAdicional ?? 0,
      unidadCobro: servicio.unidadCobro ?? 'POR_RESERVA'
    }]));
    Object.assign(this.form, {
      nombre: local.nombre,
      descripcion: local.descripcion ?? '',
      direccion: local.direccion,
      whatsappReservas: local.whatsappReservas ? '+' + local.whatsappReservas : '',
      distrito: local.distrito,
      ciudad: local.ciudad,
      latitud: local.latitud ?? null,
      longitud: local.longitud ?? null,
      capacidad: local.capacidad,
      precioPorHora: local.precioPorHora,
      tipoReserva: local.tipoReserva,
      politicaCancelacion: local.politicaCancelacion,
      idServicios: local.servicios?.map((service) => service.idServicio) ?? []
    });
    this.editingId = local.idLocal;
    this.formOpen = true;
    this.actionError = '';
    this.successMessage = '';
  }

  closeForm(): void {
    this.formOpen = false;
    this.editingId = '';
    this.actionError = '';
  }

  toggleService(idServicio: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const selected = new Set(this.form.idServicios ?? []);
    if (event.target.checked) {
      selected.add(idServicio);
      const porPersona = this.servicios.find((servicio) => servicio.idServicio === idServicio)?.ficha?.precioPorPersona;
      this.configuracionServicios[idServicio] ??= {
        precioAdicional: porPersona ?? null, unidadCobro: porPersona == null ? 'POR_RESERVA' : 'POR_PERSONA'
      };
    } else {
      selected.delete(idServicio);
    }
    this.form.idServicios = [...selected];
  }

  setLocalLocation(point: LocalCoordinates | null): void {
    this.form.latitud = point?.latitud ?? null;
    this.form.longitud = point?.longitud ?? null;
  }

  saveLocal(): void {
    if (this.saving || this.uploading) return;

    const capacidad = Number(this.form.capacidad);
    const precio = Number(this.form.precioPorHora);
    const precioFormatoValido = /^\d{1,8}(\.\d{1,2})?$/.test(String(this.form.precioPorHora));
    if (!this.form.nombre.trim() || !this.form.direccion.trim() || !this.form.distrito.trim()
      || !this.form.ciudad.trim() || !Number.isInteger(capacidad) || capacidad < 1
      || !Number.isFinite(precio) || precio <= 0 || !precioFormatoValido) {
      this.actionError = 'Completa los campos obligatorios. La capacidad debe ser un entero positivo y el precio debe tener hasta 8 dígitos enteros y 2 decimales.';
      return;
    }

    const wasEditing = Boolean(this.editingId);
    const whatsappReservas = (this.form.whatsappReservas ?? '').trim().replace(/[\s()-]/g, '');
    if (whatsappReservas && !/^\+?[1-9][0-9]{7,14}$/.test(whatsappReservas)) {
      this.actionError = 'Ingresa un número de WhatsApp con código de país, por ejemplo +51 987 654 321.';
      return;
    }
    const { latitud, longitud, ...form } = this.form;
    if (!wasEditing && (latitud == null || longitud == null)) {
      this.actionError = 'Marca en el mapa la ubicación del local antes de enviarlo a aprobación.';
      return;
    }
    if ((latitud == null) !== (longitud == null) || (latitud != null && longitud != null
      && (!Number.isFinite(latitud) || !Number.isFinite(longitud) || Math.abs(latitud) > 90 || Math.abs(longitud) > 180))) {
      this.actionError = 'Ingresa las dos coordenadas válidas o deja ambos campos vacíos.';
      return;
    }
    const original = this.locales.find((local) => local.idLocal === this.editingId);
    const coordinatesChanged = (latitud ?? null) !== (original?.latitud ?? null)
      || (longitud ?? null) !== (original?.longitud ?? null);
    const serviciosConfigurados: ConfiguracionServicioLocal[] = [];
    for (const idServicio of this.form.idServicios ?? []) {
      const servicio = this.configuracionServicios[idServicio];
      const monto = servicio?.precioAdicional;
      if (monto == null || !/^\d{1,8}(\.\d{1,2})?$/.test(String(monto))) {
        this.actionError = 'Indica un precio válido para cada servicio. Usa S/ 0 si está incluido.';
        return;
      }
      serviciosConfigurados.push({
        idServicio, precioAdicional: monto, unidadCobro: servicio.unidadCobro,
        nombre: servicio.nombre?.trim() || null, descripcion: servicio.descripcion?.trim() || null
      });
    }
    const payload: RequestLocal = {
      ...form,
      ...(coordinatesChanged ? {
        latitud: latitud == null ? null : Number(latitud.toFixed(6)),
        longitud: longitud == null ? null : Number(longitud.toFixed(6))
      } : {}),
      nombre: this.form.nombre.trim(),
      direccion: this.form.direccion.trim(),
      ...(whatsappReservas || this.form.whatsappReservas != null ? { whatsappReservas } : {}),
      distrito: this.form.distrito.trim(),
      ciudad: this.form.ciudad.trim(),
      capacidad: Number(this.form.capacidad),
      precioPorHora: Number(this.form.precioPorHora),
      serviciosConfigurados
    };
    const request = wasEditing
      ? this.localesApi.actualizarLocalPropietario(this.editingId, payload)
      : this.localesApi.publicarLocal(payload);

    this.saving = true;
    this.actionError = '';
    this.successMessage = '';
    this.subscriptions.add(
      request.pipe(finalize(() => this.saving = false)).subscribe({
        next: (local) => {
          this.formOpen = false;
          this.editingId = '';
          this.successMessage = wasEditing
            ? local.estado === 'PENDIENTE'
              ? 'Los cambios se guardaron. El local quedó pendiente de aprobación.'
              : 'Los cambios del local se guardaron.'
            : 'Local enviado. Quedará pendiente de aprobación antes de publicarse.';
          this.loadLocals(local.idLocal);
        },
        error: (error: ApiErrorPayload) => {
          this.actionError = error?.messages?.length
            ? error.messages.join(' ')
            : 'No se pudo guardar el local. Revisa los datos e inténtalo nuevamente.';
        }
      })
    );
  }

  changeLocalStatus(local: ResponseLocal): void {
    const request = local.estado === 'ACTIVO'
      ? this.localesApi.pausarLocalPropietario(local.idLocal)
      : this.localesApi.reactivarLocalPropietario(local.idLocal);
    this.actionError = '';
    this.subscriptions.add(
      request.subscribe({
        next: () => {
          this.successMessage = local.estado === 'ACTIVO' ? 'El local quedó pausado.' : 'El local está activo nuevamente.';
          this.loadLocals(local.idLocal);
        },
        error: () => this.actionError = 'No se pudo cambiar el estado del local.'
      })
    );
  }

  loadBlocks(idLocal: string): void {
    this.loadingBlocks = true;
    this.subscriptions.add(
      this.imagenesBloqueosApi.listarBloqueosPorLocal(idLocal).pipe(
        finalize(() => this.loadingBlocks = false)
      ).subscribe({
        next: (blocks) => this.bloqueos = blocks,
        error: () => this.actionError = 'No se pudieron cargar los bloqueos de este local.'
      })
    );
  }

  addBlock(): void {
    if (!this.selectedLocalId || !this.blockForm.fechaInicio || !this.blockForm.fechaFin
      || this.blockForm.fechaFin <= this.blockForm.fechaInicio) {
      this.actionError = 'Indica un rango de fechas válido para bloquear el local.';
      return;
    }

    const payload: RequestBloqueoHorario = {
      idLocal: this.selectedLocalId,
      fechaInicio: this.blockForm.fechaInicio,
      fechaFin: this.blockForm.fechaFin,
      motivo: this.blockForm.motivo?.trim() || null
    };
    this.blocking = true;
    this.actionError = '';
    this.subscriptions.add(
      this.imagenesBloqueosApi.registrarBloqueoHorario(payload).pipe(
        finalize(() => this.blocking = false)
      ).subscribe({
        next: (block) => {
          this.bloqueos = [...this.bloqueos, block].sort((a, b) =>
            a.fechaInicio.localeCompare(b.fechaInicio)
          );
          this.blockForm = { fechaInicio: '', fechaFin: '', motivo: '' };
          this.successMessage = 'El horario quedó bloqueado.';
        },
        error: () => this.actionError = 'No se pudo bloquear ese horario. Puede coincidir con una reserva o con otro bloqueo.'
      })
    );
  }

  removeBlock(block: ResponseBloqueoHorario): void {
    this.subscriptions.add(
      this.imagenesBloqueosApi.eliminarBloqueoHorario(block.idBloqueoHorario).subscribe({
        next: () => {
          this.bloqueos = this.bloqueos.filter((item) => item.idBloqueoHorario !== block.idBloqueoHorario);
          this.successMessage = 'El bloqueo se eliminó.';
        },
        error: () => this.actionError = 'No se pudo eliminar el bloqueo.'
      })
    );
  }

  selectPhotos(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;

    this.selectedPhotos = [];
    this.photoStatus = '';
    const mb = 1024 * 1024;
    if (files.length > 10 || files.some((file) => !file.size || file.size > 10 * mb)
        || files.reduce((total, file) => total + file.size, 0) > 40 * mb) {
      this.photoError = 'Elige hasta 10 fotos de hasta 10 MB cada una y 40 MB en total.';
      return;
    }
    this.selectedPhotos = files;
    this.photoError = '';
  }

  uploadPhotos(): void {
    const idLocal = this.selectedLocalId;
    if (!idLocal || !this.selectedPhotos.length || this.uploading) return;

    this.uploading = true;
    this.photoError = '';
    this.photoStatus = '';
    this.subscriptions.add(
      this.imagenesBloqueosApi.subirFotos(idLocal, this.selectedPhotos).pipe(
        finalize(() => this.uploading = false)
      ).subscribe({
        next: (photos) => {
          this.selectedPhotos = [];
          this.photoStatus = photos.length === 1 ? 'Se guardó una foto.' : `Se guardaron ${photos.length} fotos.`;
          this.loadLocals(idLocal, false);
        },
        error: (error: ApiErrorPayload) => {
          this.photoError = error?.messages?.join(' ') || 'No se pudieron subir las fotos. Inténtalo nuevamente.';
        }
      })
    );
  }

  trackImage(_index: number, image: ResponseImagenLocal): string {
    return image.idImagenLocal;
  }

  private resetPhotoSelection(): void {
    this.selectedPhotos = [];
    this.photoError = '';
    this.photoStatus = '';
  }

  removeImage(idImagenLocal: string): void {
    const localId = this.selectedLocalId;
    this.subscriptions.add(
      this.imagenesBloqueosApi.eliminarImagenLocal(idImagenLocal).subscribe({
        next: () => {
          this.successMessage = 'La imagen se eliminó.';
          this.loadLocals(localId);
        },
        error: () => this.actionError = 'No se pudo eliminar la imagen.'
      })
    );
  }

  private emptyLocalForm(): RequestLocal {
    return {
      nombre: '',
      descripcion: '',
      direccion: '',
      whatsappReservas: '',
      distrito: '',
      ciudad: '',
      latitud: null,
      longitud: null,
      capacidad: 1,
      precioPorHora: 1,
      tipoReserva: 'POR_HORA',
      politicaCancelacion: 'FLEXIBLE',
      idServicios: []
    };
  }
}
