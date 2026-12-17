import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../security/auth.service';
import { OptionMenuService } from '../../../observable/option-menu/option-menu.service';
import { RequestUsuario } from '../../../api/models/models';

interface ApiErrorPayload {
  status?: number;
  messages?: string[];
}

@Component({
  selector: 'app-user-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './user-register.html',
  styleUrl: './user-register.css'
})
export class UserRegisterComponent {
  model: RequestUsuario = {
    nombre: '',
    apellido: '',
    correo: '',
    contrasena: '',
    telefono: ''
  };

  loading = false;
  errors: string[] = [];

  constructor(
    private readonly auth: AuthService,
    private readonly menu: OptionMenuService,
    private readonly router: Router
  ) {}

  onSubmit(): void {
    this.errors = [];

    if (
      !this.model.nombre.trim() ||
      !this.model.apellido.trim() ||
      !this.model.correo.trim() ||
      !this.model.contrasena
    ) {
      this.errors = ['Completa nombre, apellido, correo y contraseña.'];
      return;
    }

    const payload: RequestUsuario = {
      nombre: this.model.nombre.trim(),
      apellido: this.model.apellido.trim(),
      correo: this.model.correo.trim().toLowerCase(),
      contrasena: this.model.contrasena,
      telefono: this.model.telefono?.trim() ? this.model.telefono.trim() : null
    };

    this.loading = true;
    this.auth.register(payload).subscribe({
      next: () => {
        this.loading = false;
        this.menu.notify('success', 'Cuenta creada correctamente. Ahora inicia sesión.');
        this.router.navigate(['/login'], { queryParams: { correo: payload.correo } });
      },
      error: (err: ApiErrorPayload) => {
        this.loading = false;
        this.errors = err?.messages?.length
          ? err.messages
          : ['No se pudo completar el registro. Revisa los datos ingresados.'];
      }
    });
  }
}