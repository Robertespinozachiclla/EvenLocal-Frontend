import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../security/auth.service';
import { OptionMenuService, ToastMessage } from '../../observable/option-menu/option-menu.service';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.css'
})
export class PublicLayoutComponent implements OnInit, OnDestroy {
  toast: ToastMessage | null = null;
  private sub?: Subscription;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    public readonly auth: AuthService,
    public readonly menu: OptionMenuService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.sub = this.menu.toast$.subscribe((t) => {
      this.toast = t;
      if (this.timer) {
        clearTimeout(this.timer);
      }
      if (t) {
        this.timer = setTimeout(() => this.menu.clearToast(), 3600);
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }

  irAPublicar(): void {
    if (!this.auth.isAuthenticated) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/publicar-local' } });
      return;
    }
    const destination = this.auth.isAdmin
      ? '/panel'
      : this.auth.isPropietario
        ? '/panel/locales'
        : '/publicar-local';
    this.router.navigate([destination]);
  }

  cerrarSesion(): void {
    this.auth.logout(false);
    this.menu.notify('info', 'Sesión cerrada.');
    this.router.navigate(['/']);
  }
}