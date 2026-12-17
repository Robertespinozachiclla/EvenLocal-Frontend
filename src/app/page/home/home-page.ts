import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LocalesApi } from '../../api/modulos/locales.api';
import { LocalPopular } from '../../../openapi/client';
import { localImageUrl } from '../../api/local-image-url';
import { FiltroBusquedaLocal, ResponseLocal } from '../../api/models/models';
import { OptionMenuService } from '../../observable/option-menu/option-menu.service';
import { Subscription, finalize, interval } from 'rxjs';

type VenueFilter = 'all' | 'hourly' | 'daily' | 'instant' | 'services';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css'
})
export class HomePageComponent implements OnInit, OnDestroy {
  @ViewChild('venuesContainer') private venuesContainer?: ElementRef<HTMLElement>;

  venues: ResponseLocal[] = [];
  favoriteIds: string[] = [];
  locationQuery = '';
  guestCount: number | null = null;
  selectedDate = '';
  selectedFilter: VenueFilter = 'all';
  appliedLocationQuery = '';
  appliedGuestCount: number | null = null;
  favoritesOnly = false;
  loading = false;
  initialLoadComplete = false;
  errorMessage = '';
  searchError = '';
  mostBooked: LocalPopular[] = [];
  popularityLoaded = false;
  popularityLoading = false;
  popularityError = false;

  private readonly subscriptions = new Subscription();
  private venueLoadSubscription?: Subscription;

  constructor(
    private readonly api: LocalesApi,
    private readonly menu: OptionMenuService
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.menu.favorites$.subscribe((favorites) => {
        this.favoriteIds = favorites;
      })
    );
    this.loadVenues();
    this.loadMostBooked();
    this.subscriptions.add(
      interval(15000).subscribe(() => {
        if (!this.loading) {
          this.loadVenues();
        }
        if (!this.popularityLoading) this.loadMostBooked();
      })
    );
  }

  ngOnDestroy(): void {
    this.venueLoadSubscription?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  get filteredVenues(): ResponseLocal[] {
    return this.venues.filter((venue) => {
      const matchesFavorites = !this.favoritesOnly || this.favoriteIds.includes(venue.idLocal);
      const matchesType = this.matchesType(venue);

      return matchesFavorites && matchesType;
    });
  }

  loadMostBooked(): void {
    if (this.popularityLoading) return;
    this.popularityLoading = true;
    this.subscriptions.add(this.api.listarMasReservados().pipe(
      finalize(() => this.popularityLoading = false)
    ).subscribe({
      next: (locals) => {
        this.mostBooked = locals;
        this.popularityLoaded = true;
        this.popularityError = false;
      },
      error: () => this.popularityError = true
    }));
  }

  loadVenues(): void {
    this.venueLoadSubscription?.unsubscribe();
    this.loading = !this.initialLoadComplete;
    this.errorMessage = '';
    const filter: FiltroBusquedaLocal = {};
    const text = this.appliedLocationQuery.trim();
    if (text) filter.texto = text;
    if (this.appliedGuestCount) filter.personas = this.appliedGuestCount;
    this.venueLoadSubscription = this.api.buscarLocalesPublicos(filter).pipe(
      finalize(() => this.loading = false)
    ).subscribe({
      next: (venues) => {
        this.venues = venues;
        this.initialLoadComplete = true;
      },
      error: () => {
        this.initialLoadComplete = true;
        this.errorMessage = 'No pudimos cargar los locales. Verifica tu conexión e inténtalo nuevamente.';
      }
    });
  }

  applySearch(event: Event): void {
    event.preventDefault();
    this.searchError = '';
    if (this.guestCount !== null && (!Number.isInteger(this.guestCount) || this.guestCount < 1)) {
      this.searchError = 'La cantidad de invitados debe ser un entero positivo.';
      return;
    }

    if (this.selectedDate && this.selectedDate < this.today) {
      this.searchError = 'Selecciona una fecha de hoy o posterior.';
      return;
    }

    this.appliedLocationQuery = this.locationQuery;
    this.appliedGuestCount = this.guestCount;
    this.loadVenues();
  }

  clearFilters(): void {
    this.locationQuery = '';
    this.guestCount = null;
    this.selectedDate = '';
    this.selectedFilter = 'all';
    this.favoritesOnly = false;
    this.appliedLocationQuery = '';
    this.appliedGuestCount = null;
    this.searchError = '';
    this.loadVenues();
  }

  onLocationInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.locationQuery = event.target.value;
      this.searchError = '';
    }
  }

  onDateInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.selectedDate = event.target.value;
      this.searchError = '';
    }
  }

  onGuestCountInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.guestCount = event.target.value ? Number(event.target.value) : null;
      this.searchError = '';
    }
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

  toggleFavorite(idLocal: string): void {
    this.menu.toggleFavorite(idLocal);
  }

  isFavorite(idLocal: string): boolean {
    return this.favoriteIds.includes(idLocal);
  }

  scrollVenues(direction: -1 | 1): void {
    this.venuesContainer?.nativeElement.scrollBy({
      left: direction * 360,
      behavior: 'smooth'
    });
  }

  coverImage(venue: ResponseLocal): string {
    const cover = venue.imagenes?.slice().sort((a, b) => a.orden - b.orden)[0]?.urlImagen;
    return (cover && localImageUrl(cover))
      || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=80';
  }

  formatPrice(price: number | string): string {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      maximumFractionDigits: 0
    }).format(Number(price));
  }

  typeLabel(type: string): string {
    switch (type) {
      case 'POR_HORA': return 'Por hora';
      case 'POR_DIA': return 'Por día';
      case 'INMEDIATA': return 'Reserva inmediata';
      default: return type.replaceAll('_', ' ').toLocaleLowerCase('es');
    }
  }

  private matchesType(venue: ResponseLocal): boolean {
    switch (this.selectedFilter) {
      case 'hourly': return venue.tipoReserva === 'POR_HORA';
      case 'daily': return venue.tipoReserva === 'POR_DIA';
      case 'instant': return venue.tipoReserva === 'INMEDIATA';
      case 'services': return Boolean(venue.servicios?.length);
      default: return true;
    }
  }
}
