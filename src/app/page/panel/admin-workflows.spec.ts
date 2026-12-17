import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalesApi } from '../../api/modulos/locales.api';
import { PagosApi } from '../../api/modulos/pagos.api';
import { ServiciosApi } from '../../api/modulos/servicios.api';
import { RequestServicio, ResponseLocal, ResponsePago } from '../../api/models/models';
import { AdminLocalApprovalsPage } from './admin-local-approvals/admin-local-approvals.page';
import { AdminPaymentsPage } from './admin-payments/admin-payments.page';
import { AdminServicesPage } from './admin-services/admin-services.page';

const pendingLocal: ResponseLocal = {
  idLocal: 'local-1',
  idUsuario: 'owner-1',
  nombre: 'Salón Nuevo',
  direccion: 'Calle 10',
  distrito: 'Miraflores',
  ciudad: 'Lima',
  capacidad: 100,
  precioPorHora: 150,
  tipoReserva: 'POR_HORA',
  politicaCancelacion: 'FLEXIBLE',
  estado: 'PENDIENTE'
};

const pendingPayment: ResponsePago = {
  idPago: 'payment-1',
  idReserva: 'reservation-1',
  monto: 300,
  metodo: 'TRANSFERENCIA',
  referenciaTransaccion: 'TRANSFER-001',
  estado: 'PENDIENTE'
};

describe('Admin review workflows', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('refreshes pending locals while the admin approval page is open', async () => {
    const listPendingLocals = vi.fn()
      .mockReturnValueOnce(of([]))
      .mockReturnValue(of([pendingLocal]));
    await TestBed.configureTestingModule({
      imports: [AdminLocalApprovalsPage],
      providers: [{ provide: LocalesApi, useValue: { listarLocalesPendientesAdmin: listPendingLocals } }]
    }).compileComponents();

    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(AdminLocalApprovalsPage);
      fixture.detectChanges();
      expect(fixture.componentInstance.locales).toEqual([]);

      await vi.advanceTimersByTimeAsync(15000);

      expect(listPendingLocals).toHaveBeenCalledTimes(2);
      expect(fixture.componentInstance.locales).toEqual([pendingLocal]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('requires a rejection reason and submits it when rejecting a venue', async () => {
    const rejectVenue = vi.fn(() => of(pendingLocal));
    await TestBed.configureTestingModule({
      imports: [AdminLocalApprovalsPage],
      providers: [{
        provide: LocalesApi,
        useValue: { listarLocalesPendientesAdmin: () => of([pendingLocal]), rechazarLocalAdmin: rejectVenue }
      }]
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminLocalApprovalsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.reject(pendingLocal);
    expect(rejectVenue).not.toHaveBeenCalled();

    component.rejectionReasons[pendingLocal.idLocal] = 'Falta acreditar el permiso';
    component.reject(pendingLocal);
    expect(rejectVenue).toHaveBeenCalledWith(pendingLocal.idLocal, 'Falta acreditar el permiso');
  });

  it('confirms approval only after the backend activates the local', async () => {
    const approvedLocal = { ...pendingLocal, estado: 'ACTIVO' };
    const listPendingLocals = vi.fn()
      .mockReturnValueOnce(of([pendingLocal]))
      .mockReturnValue(of([]));
    const approveLocal = vi.fn(() => of(approvedLocal));
    await TestBed.configureTestingModule({
      imports: [AdminLocalApprovalsPage],
      providers: [{
        provide: LocalesApi,
        useValue: { listarLocalesPendientesAdmin: listPendingLocals, aprobarLocalAdmin: approveLocal }
      }]
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminLocalApprovalsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.approve(pendingLocal);

    expect(approveLocal).toHaveBeenCalledWith(pendingLocal.idLocal);
    expect(component.successMessage).toContain('fue aprobado');
    expect(component.locales).toEqual([]);
  });

  it('calls the payment approval endpoint and reports the result', async () => {
    const approvePayment = vi.fn(() => of(pendingPayment));
    await TestBed.configureTestingModule({
      imports: [AdminPaymentsPage],
      providers: [{
        provide: PagosApi,
        useValue: { listarPagosPendientesAdmin: () => of([pendingPayment]), aprobarPagoAdmin: approvePayment }
      }]
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminPaymentsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.review(pendingPayment, 'approve');

    expect(approvePayment).toHaveBeenCalledWith(pendingPayment.idPago);
    expect(component.successMessage).toContain('reserva quedó confirmada');
  });

  it('trims and submits a bar service with drink options and bottle pricing', async () => {
    const createService = vi.fn((request: RequestServicio) => of({
      idServicio: 'service-1',
      nombre: request.nombre,
      descripcion: request.descripcion ?? undefined
    }));
    await TestBed.configureTestingModule({
      imports: [AdminServicesPage],
      providers: [{
        provide: ServiciosApi,
        useValue: { listarServiciosPublicos: () => of([]), registrarServicioAdmin: createService }
      }]
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminServicesPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.startNew();
    component.form = { nombre: '  Barra de prueba  ', descripcion: '  Carta de bebidas  ' };
    component.category = 'BARRA';
    component.pricePerPerson = 95;
    component.duration = 4;
    component.sections = [{ titulo: '  Pisco ', detalle: ' Quebranta ' }];
    component.bottles = [{ nombre: ' Tabernero ', precio: 110 }];

    component.save();

    expect(createService).toHaveBeenCalledWith({
      nombre: 'Barra de prueba',
      descripcion: 'Carta de bebidas',
      ficha: {
        categoria: 'BARRA', precioPorPersona: 95, duracionHoras: 4,
        secciones: [{ titulo: 'Pisco', detalle: 'Quebranta' }],
        botellas: [{ nombre: 'Tabernero', precio: 110 }]
      }
    });
    expect(component.successMessage).toContain('agregó al catálogo');
  });
});
