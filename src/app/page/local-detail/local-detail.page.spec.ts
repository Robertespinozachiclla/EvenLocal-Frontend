import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalesApi } from '../../api/modulos/locales.api';
import { ReservasApi } from '../../api/modulos/reservas.api';
import { ResenasApi } from '../../api/modulos/resenas.api';
import { AuthService } from '../../security/auth.service';
import { LocalDetailPage } from './local-detail.page';

describe('LocalDetailPage', () => {
  const availability = vi.fn(() => of([
    { fechaInicio: '2035-09-11T15:00:00', fechaFin: '2035-09-11T17:00:00' },
    { fechaInicio: '2035-09-12T00:00:00', fechaFin: '2035-09-13T00:00:00' }
  ]));
  const createReservation = vi.fn(() => of({
    idReserva: 'res-1',
    idUsuario: 'user-2',
    idLocal: 'loc-1',
    fechaInicio: '2035-09-10T18:00:00',
    fechaFin: '2035-09-10T20:00:00',
    cantidadPersonas: 25,
    precioPorHora: 100,
    montoTotal: 200,
    fechaExpiracion: '2035-09-10T18:00:00',
    estado: 'PENDIENTE'
  }));

  beforeEach(async () => {
    createReservation.mockClear();
    await TestBed.configureTestingModule({
      imports: [LocalDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ idLocal: 'loc-1' })),
            queryParamMap: of(convertToParamMap({ fecha: '2035-09-10' }))
          }
        },
        {
          provide: LocalesApi,
          useValue: {
            obtenerLocalPublico: () => of({
              idLocal: 'loc-1',
              idUsuario: 'owner-1',
              nombre: 'Salón de prueba',
              direccion: 'Av. Lima 123',
              distrito: 'Miraflores',
              ciudad: 'Lima',
              capacidad: 50,
              precioPorHora: 100,
              tipoReserva: 'POR_HORA',
              politicaCancelacion: 'FLEXIBLE',
              estado: 'ACTIVO',
              servicios: [],
              imagenes: [],
              latitud: -12.121106,
              longitud: -77.029682
            }),
            consultarDisponibilidad: availability
          }
        },
        { provide: ReservasApi, useValue: { crearReserva: createReservation } },
        { provide: ResenasApi, useValue: { listarResenasPorLocal: () => of([]) } },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: true,
            currentUser: { idUsuario: 'user-2', rol: 'CLIENTE' }
          }
        }
      ]
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('submits a valid reservation request and displays its status', () => {
    const fixture = TestBed.createComponent(LocalDetailPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.startTime = '18:00';
    page.endTime = '20:00';
    page.guestCount = 25;

    page.submitReservation();

    expect(createReservation).toHaveBeenCalledWith({
      idLocal: 'loc-1',
      fechaInicio: '2035-09-10T18:00:00',
      fechaFin: '2035-09-10T20:00:00',
      cantidadPersonas: 25,
      idServicios: [],
      montoEsperado: 200
    });
    expect(page.reservation?.estado).toBe('PENDIENTE');
    expect(page.successMessage).toBe('Tu solicitud de reserva se envió correctamente.');
  });

  it('requires on-the-hour times and includes all overnight rental hours in the total', () => {
    const fixture = TestBed.createComponent(LocalDetailPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.startDate = '2035-09-10';
    page.startTime = '18:00';
    page.endDate = '2035-09-11';
    page.endTime = '03:36';

    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector<HTMLInputElement>('[name="startTime"]')?.step).toBe('3600');
    expect(root.querySelector<HTMLInputElement>('[name="endTime"]')?.step).toBe('3600');
    expect(page.hasInvalidHourSelection).toBe(true);
    expect(page.estimatedTotal).toBeNull();
    page.submitReservation();
    expect(createReservation).not.toHaveBeenCalled();
    expect(page.errorMessage).toContain('horas en punto');

    page.endTime = '03:00';
    expect(page.hasInvalidHourSelection).toBe(false);
    expect(page.estimatedHours).toBe(9);
    expect(page.estimatedTotal).toBe(900);
    page.submitReservation();

    expect(createReservation).toHaveBeenCalledWith(expect.objectContaining({
      fechaInicio: '2035-09-10T18:00:00',
      fechaFin: '2035-09-11T03:00:00',
      montoEsperado: 900
    }));
  });

  it('moves the end date to the next day when the end time is earlier than the start time', () => {
    const fixture = TestBed.createComponent(LocalDetailPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.startDate = '2035-09-18';
    page.endDate = '2035-09-18';
    page.startTime = '19:00';
    page.endTime = '02:00';
    page.adjustEndDateForOvernight();

    expect(page.endDate).toBe('2035-09-19');
    expect(page.estimatedHours).toBe(7);
    expect(page.estimatedTotal).toBe(700);

    page.submitReservation();

    expect(createReservation).toHaveBeenCalledWith(expect.objectContaining({
      fechaInicio: '2035-09-18T19:00:00',
      fechaFin: '2035-09-19T02:00:00',
      montoEsperado: 700
    }));
  });

  it('shows owner-configured service prices and submits the combined hourly and service total', () => {
    const fixture = TestBed.createComponent(LocalDetailPage);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.venue = {
      ...page.venue!,
      servicios: [
        { idServicio: 'service-1', nombre: 'Catering', precioAdicional: 50, unidadCobro: 'POR_RESERVA' },
        { idServicio: 'service-2', nombre: 'Decoración', precioAdicional: 20, unidadCobro: 'POR_PERSONA' }
      ]
    };
    page.guestCount = 3;
    fixture.changeDetectorRef.detectChanges();

    const root: HTMLElement = fixture.nativeElement;
    const checkboxes = root.querySelectorAll<HTMLInputElement>('.local-booking-service input');
    expect(root.textContent).toContain('S/ 50');
    expect(root.textContent).toContain('S/ 20');
    checkboxes[0].click();
    checkboxes[1].click();
    fixture.changeDetectorRef.detectChanges();

    expect(page.selectedServicesTotal).toBe(110);
    expect(root.textContent).toContain('Subtotal de servicios adicionales');
    expect(root.textContent).toContain('S/ 110');

    page.startDate = '2035-09-10';
    page.startTime = '18:00';
    page.endDate = '2035-09-10';
    page.endTime = '20:00';
    fixture.changeDetectorRef.detectChanges();

    expect(page.estimatedRentalTotal).toBe(200);
    expect(page.selectedServicesTotal).toBe(110);
    expect(page.estimatedTotal).toBe(310);
    expect(root.textContent).toContain('Monto total a pagar (estimado)');
    expect(root.textContent).toContain('S/ 310');

    page.submitReservation();

    expect(createReservation).toHaveBeenCalledWith(expect.objectContaining({
      idServicios: ['service-1', 'service-2'],
      montoEsperado: 310
    }));
  });

  it('shows partial and full days and fills the reservation date when a day has room', () => {
    const fixture = TestBed.createComponent(LocalDetailPage);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(availability).toHaveBeenCalledWith('loc-1', '2035-09-01', '2035-10-01');
    root.querySelector<HTMLButtonElement>('[aria-label="2035-09-12, Sin horas disponibles"]')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.startDate).toBe('2035-09-10');
    root.querySelector<HTMLButtonElement>('[aria-label="2035-09-11, Algunas horas ocupadas"]')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('15:00–17:00');
    expect(fixture.componentInstance.startDate).toBe('2035-09-11');
    expect(root.querySelector('iframe')?.src).toContain('marker=-12.121106%2C-77.029682');
  });
});
