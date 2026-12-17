import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, finalize, Subscription } from 'rxjs';
import { ReservasApi } from '../../api/modulos/reservas.api';
import { LocalesApi } from '../../api/modulos/locales.api';
import { reservationWhatsApp } from '../../api/reservation-whatsapp';
import { localImageUrl } from '../../api/local-image-url';
import { ResenasApi } from '../../api/modulos/resenas.api';
import { RequestReserva, ResponseImagenLocal, ResponseLocal, ResponseResena, ResponseReserva, ResponseServicio } from '../../api/models/models';
import { AuthService } from '../../security/auth.service';
import { ServiceDetailsComponent } from '../../layout/service-details.component';
import { AvailabilityCalendarComponent } from './availability-calendar.component';

interface ApiErrorPayload {
  messages?: string[];
}

@Component({
  selector: 'app-local-detail-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AvailabilityCalendarComponent, ServiceDetailsComponent],
  templateUrl: './local-detail.page.html',
  styleUrl: './local-detail.page.css'
})
export class LocalDetailPage implements OnInit, OnDestroy {
  readonly whatsappLink = reservationWhatsApp;
  venue: ResponseLocal | null = null;
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  reservation: ResponseReserva | null = null;
  startDate = '';
  startTime = '';
  endDate = '';
  endTime = '';
  guestCount = 1;
  selectedServiceIds: string[] = [];
  calendarDate = '';
  availabilityVersion = 0;
  photos: ResponseImagenLocal[] = [];
  activePhoto = 0;
  mapUrl: SafeResourceUrl | null = null;
  directionsUrl = '';
  reviews: ResponseResena[] = [];
  reviewsLoading = false;
  reviewsError = false;

  private readonly subscriptions = new Subscription();
  private venueRequests = new Subscription();

  constructor(
    private readonly reservasApi: ReservasApi,
    private readonly localesApi: LocalesApi,
    private readonly resenasApi: ResenasApi,
    public readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
        const idLocal = params.get('idLocal');
        if (!idLocal) {
          this.errorMessage = 'No se indicó qué local quieres consultar.';
          return;
        }

        const selectedDate = query.get('fecha') ?? '';
        this.calendarDate = selectedDate;
        this.startDate = selectedDate;
        this.endDate = selectedDate;
        this.startTime = '';
        this.endTime = '';
        this.selectedServiceIds = [];
        this.reservation = null;
        this.successMessage = '';
        this.loadVenue(idLocal);
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.venueRequests.unsubscribe();
  }

  get today(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
    return `${part('year')}-${part('month')}-${part('day')}`;
  }

  get isOwnVenue(): boolean {
    return Boolean(this.venue && this.auth.currentUser?.idUsuario === this.venue.idUsuario);
  }

  get estimatedHours(): number | null {
    if (!this.venue || !this.startDate || !this.startTime || !this.endDate || !this.endTime) {
      return null;
    }
    if (!this.isOnTheHour(this.startTime) || !this.isOnTheHour(this.endTime)) return null;

    const start = Date.parse(`${this.startDate}T${this.startTime}:00Z`);
    const end = Date.parse(`${this.endDate}T${this.endTime}:00Z`);
    const durationHours = (end - start) / 3_600_000;
    return Number.isInteger(durationHours) && durationHours > 0 ? durationHours : null;
  }

  get hasInvalidHourSelection(): boolean {
    return [this.startTime, this.endTime]
      .some((time) => Boolean(time) && !this.isOnTheHour(time));
  }

  get selectedServicesTotal(): number {
    const totalCents = (this.venue?.servicios ?? [])
      .filter((service) => this.selectedServiceIds.includes(service.idServicio))
      .reduce((total, service) => total + this.serviceSubtotalCents(service), 0);
    return totalCents / 100;
  }

  get estimatedRentalTotal(): number | null {
    if (!this.venue || this.estimatedHours === null) return null;
    return Math.round(Number(this.venue.precioPorHora) * 100) * this.estimatedHours / 100;
  }

  get estimatedTotal(): number | null {
    if (!this.venue || this.estimatedHours === null) return null;
    const rentalCents = Math.round(Number(this.venue.precioPorHora) * 100) * this.estimatedHours;
    const servicesCents = (this.venue.servicios ?? [])
      .filter((service) => this.selectedServiceIds.includes(service.idServicio))
      .reduce((total, service) => total + this.serviceSubtotalCents(service), 0);
    return (rentalCents + servicesCents) / 100;
  }

  get averageRating(): number | null {
    if (!this.reviews.length) return null;
    return this.reviews.reduce((sum, review) => sum + review.calificacion, 0) / this.reviews.length;
  }

  selectCalendarDate(date: string): void {
    this.startDate = date;
    this.endDate = date;
    this.startTime = '';
    this.endTime = '';
    this.errorMessage = '';
  }

  adjustEndDateForOvernight(): void {
    if (!this.startDate || this.endDate !== this.startDate || !this.startTime || !this.endTime
      || this.endTime >= this.startTime) {
      return;
    }

    const nextDay = new Date(`${this.startDate}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    this.endDate = nextDay.toISOString().slice(0, 10);
  }

  isSelectableAdditionalService(service: ResponseServicio): boolean {
    const price = Number(service.precioAdicional);
    return service.precioAdicional != null && Number.isFinite(price) && price > 0;
  }

  serviceSubtotal(service: ResponseServicio): number {
    return this.serviceSubtotalCents(service) / 100;
  }

  toggleAdditionalService(idServicio: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const selected = new Set(this.selectedServiceIds);
    if (event.target.checked) {
      const service = this.venue?.servicios?.find((item) => item.idServicio === idServicio);
      if (service && this.isSelectableAdditionalService(service)) selected.add(idServicio);
    } else {
      selected.delete(idServicio);
    }
    this.selectedServiceIds = [...selected];
  }

  reservationType(type: string): string {
    if (type === 'INMEDIATA') return 'Reserva inmediata';
    if (type === 'POR_DIA') return 'Alquiler por día';
    if (type === 'TODOS') return 'Horario flexible · cobro por hora';
    return 'Alquiler por hora';
  }

  cancellationTerm(policy: string): string {
    if (policy === 'FLEXIBLE') return '48 horas';
    if (policy === 'MODERADA') return '5 días';
    if (policy === 'ESTRICTA') return '14 días';
    return '';
  }

  loginToReserve(): void {
    this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  submitReservation(): void {
    if (!this.venue || this.reservation || this.saving) {
      return;
    }
    if (!this.auth.isAuthenticated) {
      this.loginToReserve();
      return;
    }
    if (this.isOwnVenue) {
      this.errorMessage = 'No puedes reservar tu propio local.';
      return;
    }
    if (!this.startDate || !this.startTime || !this.endDate || !this.endTime
      || !Number.isInteger(this.guestCount) || this.guestCount < 1
      || this.guestCount > this.venue.capacidad) {
      this.errorMessage = 'Completa fechas, horarios y una cantidad válida de invitados.';
      return;
    }
    if (!this.isOnTheHour(this.startTime) || !this.isOnTheHour(this.endTime)) {
      this.errorMessage = 'Selecciona horas en punto, con los minutos en 00.';
      return;
    }

    const fechaInicio = `${this.startDate}T${this.startTime}:00`;
    const fechaFin = `${this.endDate}T${this.endTime}:00`;
    const startTimestamp = Date.parse(`${fechaInicio}Z`);
    const endTimestamp = Date.parse(`${fechaFin}Z`);
    if (fechaInicio <= this.limaNow()) {
      this.errorMessage = 'La fecha y hora de inicio deben ser futuras.';
      return;
    }
    if (endTimestamp <= startTimestamp || (endTimestamp - startTimestamp) % 3_600_000 !== 0) {
      this.errorMessage = 'El horario de fin debe ser posterior al inicio y completar horas enteras.';
      return;
    }

    const montoEsperado = this.estimatedTotal;
    if (montoEsperado === null) {
      this.errorMessage = 'No se pudo calcular el total. Verifica las fechas, horarios y servicios seleccionados.';
      return;
    }

    const payload: RequestReserva = {
      idLocal: this.venue.idLocal,
      fechaInicio,
      fechaFin,
      cantidadPersonas: this.guestCount,
      idServicios: [...this.selectedServiceIds],
      montoEsperado
    };
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.subscriptions.add(
      this.reservasApi.crearReserva(payload).pipe(
        finalize(() => this.saving = false)
      ).subscribe({
        next: (reservation) => {
          this.reservation = reservation;
          this.availabilityVersion++;
          this.successMessage = 'Tu solicitud de reserva se envió correctamente.';
        },
        error: (error: ApiErrorPayload & { status?: number }) => {
          if (error?.status === 409) this.availabilityVersion++;
          this.errorMessage = error?.messages?.join(' ')
            || 'No se pudo enviar la solicitud. Verifica los horarios e inténtalo nuevamente.';
        }
      })
    );
  }

  private loadVenue(idLocal: string): void {
    this.venueRequests.unsubscribe();
    this.venueRequests = new Subscription();
    this.loading = true;
    this.errorMessage = '';
    this.venue = null;
    this.venueRequests.add(
      this.localesApi.obtenerLocalPublico(idLocal).pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (venue) => {
          this.venue = venue;
          this.photos = (venue.imagenes ?? []).filter((photo) => photo.urlImagen)
            .map((photo) => ({ ...photo, urlImagen: localImageUrl(photo.urlImagen) }))
            .sort((a, b) => a.orden - b.orden);
          this.activePhoto = 0;
          this.setLocation(venue);
          this.loadReviews(idLocal);
        },
        error: (error: ApiErrorPayload) => {
          this.errorMessage = error?.messages?.join(' ') || 'No se pudo cargar este local.';
        }
      })
    );
  }

  private loadReviews(idLocal: string): void {
    this.reviews = [];
    this.reviewsLoading = true;
    this.reviewsError = false;
    this.venueRequests.add(this.resenasApi.listarResenasPorLocal(idLocal).pipe(
      finalize(() => this.reviewsLoading = false)
    ).subscribe({
      next: (reviews) => this.reviews = reviews,
      error: () => this.reviewsError = true
    }));
  }

  private setLocation(venue: ResponseLocal): void {
    const { latitud, longitud } = venue;
    const address = [venue.direccion, venue.distrito, venue.ciudad].filter(Boolean).join(', ');
    const hasCoordinates = typeof latitud === 'number' && typeof longitud === 'number'
      && Math.abs(latitud) <= 90 && Math.abs(longitud) <= 180;
    const destination = hasCoordinates ? `${latitud},${longitud}` : address;
    this.directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
    this.mapUrl = null;
    if (hasCoordinates && Math.abs(latitud) < 85 && Math.abs(longitud) < 179.99) {
      const bounds = [longitud - .007, latitud - .004, longitud + .007, latitud + .004];
      const options = new URLSearchParams({ bbox: bounds.join(','), layer: 'mapnik', marker: destination });
      this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.openstreetmap.org/export/embed.html?${options}`);
    }
  }

  private limaNow(): string {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }).format(new Date()).replace(' ', 'T');
  }

  private serviceSubtotalCents(service: ResponseServicio): number {
    if (!this.isSelectableAdditionalService(service)) return 0;
    const priceCents = Math.round(Number(service.precioAdicional) * 100);
    return priceCents * (service.unidadCobro === 'POR_PERSONA' ? this.guestCount : 1);
  }

  private isOnTheHour(time: string): boolean {
    return /^(?:[01]\d|2[0-3]):00$/.test(time);
  }
}
