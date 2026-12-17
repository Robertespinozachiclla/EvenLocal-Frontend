import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../security/auth.service';
import { LocalesApi } from '../../../api/modulos/locales.api';
import { PagosApi } from '../../../api/modulos/pagos.api';
import { SolicitudesPropietarioApi } from '../../../api/modulos/solicitudes-propietario.api';
import { catchError, finalize, forkJoin, map, Observable, of, Subscription } from 'rxjs';

@Component({
  selector: 'app-panel-overview-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './panel-overview.page.html',
  styleUrl: './panel-overview.page.css'
})
export class PanelOverviewPage implements OnInit, OnDestroy {
  loading = false;
  counts = { owners: null as number | null, venues: null as number | null, payments: null as number | null };
  private request?: Subscription;

  constructor(public readonly auth: AuthService, private readonly locales: LocalesApi,
    private readonly pagos: PagosApi, private readonly solicitudes: SolicitudesPropietarioApi) {}

  ngOnInit(): void {
    if (this.auth.isAdmin) this.refresh();
  }

  ngOnDestroy(): void { this.request?.unsubscribe(); }

  refresh(): void {
    if (this.loading) return;
    this.loading = true;
    this.request = forkJoin({
      owners: this.count(this.solicitudes.pendientes()),
      venues: this.count(this.locales.listarLocalesPendientesAdmin()),
      payments: this.count(this.pagos.listarPagosPendientesAdmin())
    }).pipe(finalize(() => this.loading = false)).subscribe(counts => this.counts = counts);
  }

  private count(source: Observable<unknown[]>): Observable<number | null> {
    return source.pipe(map(items => items.length), catchError(() => of(null)));
  }
}
