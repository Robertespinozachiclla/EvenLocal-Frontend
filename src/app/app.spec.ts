import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { LocalesApi } from './api/modulos/locales.api';
import { ServiciosApi } from './api/modulos/servicios.api';
import { ImagenesBloqueosApi } from './api/modulos/imagenes-bloqueos.api';
import { ReservasApi } from './api/modulos/reservas.api';
import { ResenasApi } from './api/modulos/resenas.api';
import { SolicitudesPropietarioApi } from './api/modulos/solicitudes-propietario.api';
import { PagosApi } from './api/modulos/pagos.api';

describe('App', () => {
  beforeEach(async () => {
    localStorage.removeItem('reserva_espacios_token');
    localStorage.removeItem('reserva_espacios_user');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        provideRouter(routes),
        { provide: ServiciosApi, useValue: { listarServiciosPublicos: () => of([]) } },
        { provide: ResenasApi, useValue: { listarResenasPorLocal: () => of([]) } },
        { provide: SolicitudesPropietarioApi, useValue: { consultar: () => of(null), pendientes: () => of([]) } },
        { provide: PagosApi, useValue: { listarPagosPendientesAdmin: () => of([]) } },
        { provide: ImagenesBloqueosApi, useValue: { listarBloqueosPorLocal: () => of([]) } },
        {
          provide: LocalesApi,
          useValue: {
            buscarLocalesPublicos: () => of([]),
            listarMasReservados: () => of([]),
            consultarDisponibilidad: () => of([]),
            listarLocalesPropietario: () => of([]),
            listarLocalesPendientesAdmin: () => of([]),
            obtenerLocalPublico: () => of({
              idLocal: 'loc-1',
              idUsuario: 'user-1',
              nombre: 'Salón de prueba',
              direccion: 'Av. Lima 123',
              distrito: 'Miraflores',
              ciudad: 'Lima',
              capacidad: 50,
              precioPorHora: 100,
              tipoReserva: 'POR_HORA',
              politicaCancelacion: 'FLEXIBLE',
              estado: 'ACTIVO'
            })
          }
        },
        {
          provide: ReservasApi,
          useValue: {
            listarReservasPropietario: () => of([]),
            listarMisReservas: () => of([]),
            crearReserva: () => of({
              idReserva: 'res-1',
              estado: 'PENDIENTE'
            })
          }
        }
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.removeItem('reserva_espacios_token');
    localStorage.removeItem('reserva_espacios_user');
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the public layout at the root route', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-public-layout')).toBeTruthy();
    expect(compiled.querySelector('app-home-page')).toBeTruthy();
  });

  it('should render the login page at /login', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/login');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-auth-shell app-user-login')).toBeTruthy();
  });

  it('should render the registration page at /register', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/register');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-auth-shell app-user-register')).toBeTruthy();
  });

  it('should render the authenticated user reservations route', async () => {
    localStorage.setItem('reserva_espacios_token', 'test-token');
    localStorage.setItem('reserva_espacios_user', JSON.stringify({ rol: 'CLIENTE' }));

    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/mis-reservas');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-my-reservations-page')).toBeTruthy();
  });

  it('should render a public venue details and booking route', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/local/loc-1');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-local-detail-page')).toBeTruthy();
  });

  it('should open the registration form from the public register button', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    fixture.detectChanges();

    const registerButton = fixture.nativeElement.querySelector('.re-btn-primary') as HTMLAnchorElement;
    expect(registerButton.getAttribute('href')).toBe('/register');

    registerButton.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/register');
    expect(fixture.nativeElement.querySelector('app-user-register')).toBeTruthy();
  });

  it('should render the admin layout at /panel for an administrator', async () => {
    localStorage.setItem('reserva_espacios_token', 'test-token');
    localStorage.setItem(
      'reserva_espacios_user',
      JSON.stringify({ rol: 'ADMINISTRADOR' })
    );

    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/panel');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-admin-layout')).toBeTruthy();
    expect(compiled.querySelector('app-panel-overview-page')).toBeTruthy();
  });

  it('should allow a proprietor to open their venue management page', async () => {
    localStorage.setItem('reserva_espacios_token', 'test-token');
    localStorage.setItem('reserva_espacios_user', JSON.stringify({ rol: 'PROPIETARIO' }));

    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/panel/locales');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-owner-locals-page')).toBeTruthy();
  });

  it('shows the company application to a client instead of publication controls', async () => {
    localStorage.setItem('reserva_espacios_token', 'test-token');
    localStorage.setItem('reserva_espacios_user', JSON.stringify({ rol: 'CLIENTE' }));
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/panel/locales');
    expect(router.url).toBe('/');
    await router.navigateByUrl('/publicar-local');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-owner-application-page input[name="ruc"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-owner-locals-page')).toBeNull();
  });

  it('should keep administrators out of proprietor-only pages', async () => {
    localStorage.setItem('reserva_espacios_token', 'test-token');
    localStorage.setItem('reserva_espacios_user', JSON.stringify({ rol: 'ADMINISTRADOR' }));

    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/panel/locales');
    fixture.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/');
    expect(fixture.nativeElement.querySelector('app-owner-locals-page')).toBeNull();
  });
});
