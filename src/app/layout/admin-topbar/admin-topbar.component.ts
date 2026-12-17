import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../security/auth.service';
import { OptionMenuService } from '../../observable/option-menu/option-menu.service';

@Component({
  selector: 'app-admin-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-topbar.component.html',
  styleUrl: './admin-topbar.component.css'
})
export class AdminTopbarComponent {
  constructor(
    public readonly auth: AuthService,
    public readonly menu: OptionMenuService,
    private readonly router: Router
  ) {}

  salir(): void {
    this.auth.logout(false);
    this.router.navigate(['/login']);
  }
}