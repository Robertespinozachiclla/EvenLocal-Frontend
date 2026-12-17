import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../security/auth.service';
import { OptionMenuService } from '../../../observable/option-menu/option-menu.service';
import { RequestLogin } from '../../../api/models/models';

interface ApiErrorPayload {
  status?: number;
  messages?: string[];
}

@Component({
  selector: 'app-user-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-login.html',
  styleUrl: './user-login.css'
})
export class UserLoginComponent {
  model: RequestLogin = {
    correo: '',
    contrasena: ''
  };

  loading = false;
  errors: string[] = [];

  constructor(
    private readonly auth: AuthService,
    private readonly menu: OptionMenuService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {
    const correoQuery = this.route.snapshot.queryParamMap.get('correo');
    if (correoQuery) {
      this.model.correo = correoQuery;
    }
  }

  onSubmit(): void {
    this.errors = [];
    const correoLimpio = this.model.correo.trim().toLowerCase();

    if (!correoLimpio || !this.model.contrasena) {
      this.errors = ['Ingresa tu correo electrónico y contraseña.'];
      return;
    }

    this.loading = true;
    this.auth.login({ correo: correoLimpio, contrasena: this.model.contrasena }).subscribe({
      next: (res) => {
        this.loading = false;
        this.menu.notify('success', `Bienvenido, ${res.usuario.nombre}.`);

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
          return;
        }

        if (res.usuario.rol === 'ADMINISTRADOR') {
          this.router.navigate(['/panel']);
          return;
        }

        if (res.usuario.rol === 'PROPIETARIO') {
          this.router.navigate(['/panel']);
        } else {
          this.router.navigate(['/']);
        }
      },
      error: (err: ApiErrorPayload) => {
        this.loading = false;
        this.errors = err?.messages?.length
          ? err.messages
          : ['No se pudo iniciar sesión. Verifica tus credenciales.'];
      }
    });
  }
}
