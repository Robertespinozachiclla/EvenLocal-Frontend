import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalesApi } from '../../../api/modulos/locales.api';
import { ServiciosApi } from '../../../api/modulos/servicios.api';
import { ImagenesBloqueosApi } from '../../../api/modulos/imagenes-bloqueos.api';
import { RequestBloqueoHorario, RequestLocal, ResponseBloqueoHorario, ResponseLocal } from '../../../api/models/models';
import { AuthService } from '../../../security/auth.service';
import { OwnerLocalsPage } from './owner-locals.page';

const local: ResponseLocal = {
  idLocal: 'local-1',
  idUsuario: 'owner-1',
  nombre: 'Salón Miraflores',
  direccion: 'Av. Larco 100',
  distrito: 'Miraflores',
  ciudad: 'Lima',
  capacidad: 100,
  precioPorHora: 150,
  tipoReserva: 'POR_HORA',
  politicaCancelacion: 'FLEXIBLE',
  estado: 'ACTIVO',
  servicios: [],
  imagenes: []
};

const block: ResponseBloqueoHorario = {
  idBloqueoHorario: 'block-1',
  idLocal: local.idLocal,
  fechaInicio: '2030-07-14T10:00',
  fechaFin: '2030-07-14T12:00',
  motivo: 'Mantenimiento'
};

describe('OwnerLocalsPage', () => {
  const listLocals = vi.fn(() => of([local]));
  const listServices = vi.fn(() => of([]));
  const listBlocks = vi.fn(() => of([]));
  const publishLocal = vi.fn((request: RequestLocal) => of({ ...local, ...request }));
  const registerBlock = vi.fn((request: RequestBloqueoHorario) => of({ ...block, ...request }));
  const uploadPhotos = vi.fn((idLocal: string, files: File[]) => of(files.map((_file, orden) => ({
    idLocal, idImagenLocal: `photo-${orden}`, urlImagen: `https://example.test/${orden}.png`, orden
  }))));

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [OwnerLocalsPage],
      providers: [
        provideRouter([]),
        { provide: LocalesApi, useValue: { listarLocalesPropietario: listLocals, publicarLocal: publishLocal } },
        { provide: ServiciosApi, useValue: { listarServiciosPublicos: listServices } },
        { provide: ImagenesBloqueosApi, useValue: { listarBloqueosPorLocal: listBlocks,
          registrarBloqueoHorario: registerBlock, subirFotos: uploadPhotos } },
        { provide: AuthService, useValue: { isPropietario: true } }
      ]
    }).compileComponents();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('submits a new venue to the backend for admin approval', () => {
    const fixture = TestBed.createComponent(OwnerLocalsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.startNewLocal();
    Object.assign(component.form, {
      nombre: 'Quinta Nueva',
      direccion: 'Camino 10',
      distrito: 'Cieneguilla',
      ciudad: 'Lima',
      capacidad: 80,
      precioPorHora: 175,
      tipoReserva: 'TODOS'
    });

    component.saveLocal();
    expect(publishLocal).not.toHaveBeenCalled();
    expect(component.actionError).toContain('Marca en el mapa');

    component.setLocalLocation({ latitud: -12.098765, longitud: -76.987654 });
    component.saveLocal();

    expect(publishLocal).toHaveBeenCalledWith(expect.objectContaining({
      nombre: 'Quinta Nueva',
      distrito: 'Cieneguilla',
      capacidad: 80,
      latitud: -12.098765,
      longitud: -76.987654,
      tipoReserva: 'TODOS',
      idServicios: []
    }));
    expect(component.successMessage).toContain('pendiente de aprobación');
  });

  it('shows backend validation details when the local request is rejected', () => {
    const fixture = TestBed.createComponent(OwnerLocalsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.startNewLocal();
    Object.assign(component.form, {
      nombre: 'Quinta Nueva',
      direccion: 'Camino 10',
      distrito: 'Cieneguilla',
      ciudad: 'Lima',
      capacidad: 80,
      precioPorHora: 175
    });
    component.setLocalLocation({ latitud: -12.098765, longitud: -76.987654 });
    publishLocal.mockImplementationOnce(() =>
      throwError(() => ({ messages: ['El nombre del local ya está registrado.'] }))
    );

    component.saveLocal();

    expect(component.actionError).toBe('El nombre del local ya está registrado.');
  });

  it('sends a block for the selected venue and rejects invalid time ranges', () => {
    const fixture = TestBed.createComponent(OwnerLocalsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.blockForm = {
      fechaInicio: '2030-07-14T10:00',
      fechaFin: '2030-07-14T12:00',
      motivo: 'Mantenimiento'
    };

    component.addBlock();

    expect(registerBlock).toHaveBeenCalledWith(expect.objectContaining({
      idLocal: local.idLocal,
      fechaInicio: '2030-07-14T10:00',
      fechaFin: '2030-07-14T12:00'
    }));
    expect(component.bloqueos).toHaveLength(1);

    registerBlock.mockClear();
    component.blockForm = {
      fechaInicio: '2030-07-14T12:00',
      fechaFin: '2030-07-14T10:00',
      motivo: ''
    };
    component.addBlock();

    expect(registerBlock).not.toHaveBeenCalled();
    expect(component.actionError).toContain('rango de fechas válido');
  });

  it('uploads all selected files together for the selected venue', () => {
    const fixture = TestBed.createComponent(OwnerLocalsPage);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
    const files = [new File(['png'], 'frente.png'), new File(['png'], 'salon.png')];
    Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event('change'));
    component.uploadPhotos();

    expect(input.multiple).toBe(true);
    expect(uploadPhotos).toHaveBeenCalledWith(local.idLocal, files);
    expect(component.photoStatus).toBe('Se guardaron 2 fotos.');
    expect(component.selectedPhotos).toEqual([]);
  });
});
