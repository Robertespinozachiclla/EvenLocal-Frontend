import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { authInterceptor } from '../security/auth.interceptor';
import { AuthService } from '../security/auth.service';
import { LocalesApi } from './modulos/locales.api';
import { UsuariosApi } from './modulos/usuarios.api';
import { provideApi } from '../../openapi/client';

describe('Feature services with the generated OpenAPI client', () => {
  const baseUrl = 'http://localhost:9090';
  let localesApi: LocalesApi;
  let usuariosApi: UsuariosApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideApi(baseUrl),
        { provide: AuthService, useValue: { token: 'test-token' } },
      ],
    });
    localesApi = TestBed.inject(LocalesApi);
    usuariosApi = TestBed.inject(UsuariosApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the search filters as query parameters', () => {
    localesApi.buscarLocalesPublicos({ texto: 'Lima centro', personas: 20 }).subscribe();
    const search = http.expectOne(({ url }) => url === `${baseUrl}/local/publico/buscar`);
    expect(search.request.method).toBe('GET');
    const params = new URL(search.request.urlWithParams).searchParams;
    expect(params.get('texto')).toBe('Lima centro');
    expect(params.get('personas')).toBe('20');
    search.flush([]);
  });

  it('sends the login DTO and uses JWT for the protected profile request', () => {
    const body = { correo: 'cliente@example.com', contrasena: 'ejemplo' };
    usuariosApi.login(body).subscribe();
    const login = http.expectOne(`${baseUrl}/usuario/login`);
    expect(login.request.method).toBe('POST');
    expect(login.request.body).toEqual(body);
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush({});

    usuariosApi.obtenerPerfil().subscribe();
    const profile = http.expectOne(`${baseUrl}/usuario/perfil`);
    expect(profile.request.headers.get('Authorization')).toBe('Bearer test-token');
    profile.flush({});
  });
});
