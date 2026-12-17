import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UsuarioControllerService, LoginControllerService } from '../../../openapi/client';
import { RequestLogin, RequestUsuario, ResponseLogin, ResponseUsuario } from '../models/models';

@Injectable({ providedIn: 'root' })
export class UsuariosApi {
  constructor(
    private readonly users: UsuarioControllerService,
    private readonly loginApi: LoginControllerService
  ) {}


  login(body: RequestLogin): Observable<ResponseLogin> {
    return this.loginApi.loginUser({ requestLogin: body });
  }

  registrarUsuario(body: RequestUsuario): Observable<ResponseUsuario> {
    return this.users.registerUser({ requestUsuario: body });
  }

  obtenerPerfil(): Observable<ResponseUsuario> {
    return this.users.getProfile();
  }
}
