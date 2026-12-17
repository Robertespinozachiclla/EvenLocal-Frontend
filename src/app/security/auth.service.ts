import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { UsuariosApi } from '../api/modulos/usuarios.api';
import {
  EnumRole,
  RequestLogin,
  RequestUsuario,
  ResponseLogin,
  ResponseUsuario
} from '../api/models/models';

const TOKEN_KEY = 'reserva_espacios_token';
const USER_KEY = 'reserva_espacios_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly tokenSubject = new BehaviorSubject<string | null>(this.readToken());
  private readonly userSubject = new BehaviorSubject<ResponseUsuario | null>(this.readUser());

  readonly token$ = this.tokenSubject.asObservable();
  readonly user$ = this.userSubject.asObservable();

  constructor(private readonly usuariosApi: UsuariosApi) {}

  get token(): string | null {
    return this.tokenSubject.value;
  }

  get currentUser(): ResponseUsuario | null {
    return this.userSubject.value;
  }

  get isAuthenticated(): boolean {
    return Boolean(this.tokenSubject.value && this.userSubject.value);
  }

  login(payload: RequestLogin): Observable<ResponseLogin> {
    return this.usuariosApi.login(payload).pipe(
      tap((res) => {
        this.saveSession(res.token, res.usuario);
      })
    );
  }

  register(payload: RequestUsuario): Observable<ResponseUsuario> {
    return this.usuariosApi.registrarUsuario(payload);
  }

  refreshProfile(): Observable<ResponseUsuario> {
    return this.usuariosApi.obtenerPerfil().pipe(
      tap((user) => {
        const currentToken = this.token;
        if (currentToken) {
          this.saveSession(currentToken, user);
        }
      })
    );
  }

  logout(redirect = false): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.tokenSubject.next(null);
    this.userSubject.next(null);
    if (redirect && typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  hasRole(...roles: EnumRole[]): boolean {
    const role = this.currentUser?.rol;
    if (!role) return false;
    return roles.includes(role as EnumRole);
  }

  get isCliente(): boolean {
    return this.hasRole('CLIENTE');
  }

  get isPropietario(): boolean {
    return this.hasRole('PROPIETARIO');
  }

  get isAdmin(): boolean {
    return this.hasRole('ADMINISTRADOR');
  }

  private saveSession(token: string, user: ResponseUsuario): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.tokenSubject.next(token);
    this.userSubject.next(user);
  }

  private readToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }

  private readUser(): ResponseUsuario | null {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ResponseUsuario;
    } catch {
      return null;
    }
  }
}
