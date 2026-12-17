import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalesApi } from '../../api/modulos/locales.api';
import { FiltroBusquedaLocal } from '../../api/models/models';
import { HomePageComponent } from './home-page';

describe('HomePageComponent', () => {
  const venues = [
    {
      idLocal: 'loc-1',
      idUsuario: 'user-1',
      nombre: 'Salón Miraflores',
      direccion: 'Av. Larco 100',
      distrito: 'Miraflores',
      ciudad: 'Lima',
      capacidad: 100,
      precioPorHora: 120,
      tipoReserva: 'POR_HORA',
      politicaCancelacion: 'FLEXIBLE',
      estado: 'ACTIVO'
    },
    {
      idLocal: 'loc-2',
      idUsuario: 'user-2',
      nombre: 'Jardín Barranco',
      direccion: 'Av. Grau 200',
      distrito: 'Barranco',
      ciudad: 'Lima',
      capacidad: 40,
      precioPorHora: 90,
      tipoReserva: 'POR_DIA',
      politicaCancelacion: 'MODERADA',
      estado: 'ACTIVO'
    }
  ];

  beforeEach(async () => {
    localStorage.removeItem('reserva_espacios_favorites');
    await TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        provideRouter([]),
        {
          provide: LocalesApi,
          useValue: {
            listarMasReservados: () => of([{ local: venues[1], reservas: 4 }, { local: venues[0], reservas: 2 }]),
            buscarLocalesPublicos: vi.fn((filter: FiltroBusquedaLocal = {}) => of(venues.filter((venue) => {
              const text = filter.texto?.toLocaleLowerCase('es');
              const matchesText = !text
                || `${venue.nombre} ${venue.distrito} ${venue.ciudad} ${venue.direccion}`
                  .toLocaleLowerCase('es').includes(text);
              const matchesGuests = !filter.personas || venue.capacidad >= filter.personas;
              const matchesDistrict = !filter.distrito || venue.distrito === filter.distrito;
              return matchesText && matchesGuests && matchesDistrict;
            })))
          }
        }
      ]
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.removeItem('reserva_espacios_favorites');
  });

  it('renders popular venues with the booking counts from the API', () => {
    const fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const cards = [...root.querySelectorAll('.most-booked-card')];
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent).toContain('Jardín Barranco');
    expect(cards[0].textContent).toContain('4 reservas');
    expect(cards[1].textContent).toContain('2 reservas');
  });

  it('filters public venues by location and capacity', () => {
    const fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();

    fixture.componentInstance.locationQuery = 'miraflores';
    fixture.componentInstance.guestCount = 50;
    fixture.componentInstance.applySearch(new Event('submit'));

    expect(fixture.componentInstance.filteredVenues.map((venue) => venue.idLocal)).toEqual(['loc-1']);
  });

  it('applies the search form and requests text and capacity filters from the API', () => {
    const fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const api = TestBed.inject(LocalesApi);
    component.locationQuery = 'Barranco';
    component.guestCount = 20;

    const form = fixture.nativeElement.querySelector('.search-pill') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(component.appliedLocationQuery).toBe('Barranco');
    expect(component.filteredVenues.map((venue) => venue.idLocal)).toEqual(['loc-2']);
    expect(api.buscarLocalesPublicos).toHaveBeenLastCalledWith({ texto: 'Barranco', personas: 20 });
  });

  it('shows only saved favorites when the favorites filter is enabled', () => {
    const fixture = TestBed.createComponent(HomePageComponent);
    fixture.detectChanges();

    fixture.componentInstance.toggleFavorite('loc-2');
    fixture.componentInstance.favoritesOnly = true;

    expect(fixture.componentInstance.filteredVenues.map((venue) => venue.idLocal)).toEqual(['loc-2']);
  });
});
