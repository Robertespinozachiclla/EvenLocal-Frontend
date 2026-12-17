import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, interval, Subscription } from 'rxjs';
import { LocalesApi } from '../../../api/modulos/locales.api';
import { ResponseLocal } from '../../../api/models/models';
import { PanelPhotoDirective } from '../../../layout/panel-photo.directive';

@Component({
  selector: 'app-admin-local-approvals-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PanelPhotoDirective],
  templateUrl: './admin-local-approvals.page.html',
  styleUrl: './admin-local-approvals.page.css'
})
export class AdminLocalApprovalsPage implements OnInit, OnDestroy {
  locales: ResponseLocal[] = [];
  rejectionReasons: Record<string, string> = {};
  loading = false;
  initialLoadComplete = false;
  processingId = '';
  errorMessage = '';
  successMessage = '';

  private readonly subscriptions = new Subscription();

  constructor(private readonly localesApi: LocalesApi) {}

  ngOnInit(): void {
    this.loadPendingLocals();
    this.subscriptions.add(
      interval(15000).subscribe(() => {
        if (!this.loading && !this.processingId) {
          this.loadPendingLocals();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadPendingLocals(): void {
    this.loading = !this.initialLoadComplete;
    this.errorMessage = '';
    this.subscriptions.add(
      this.localesApi.listarLocalesPendientesAdmin().pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (locals) => {
          this.locales = locals;
          this.initialLoadComplete = true;
        },
        error: () => {
          this.initialLoadComplete = true;
          this.errorMessage = 'No se pudieron cargar los locales pendientes.'
        }
      })
    );
  }

  approve(local: ResponseLocal): void {
    this.review(local, 'approve');
  }

  reject(local: ResponseLocal): void {
    const reason = this.rejectionReasons[local.idLocal]?.trim();
    if (!reason) {
      this.errorMessage = 'Escribe un motivo antes de rechazar el local.';
      return;
    }
    this.review(local, 'reject', reason);
  }

  serviceNames(local: ResponseLocal): string {
    return local.servicios?.map((service) => service.nombre).join(', ') || '—';
  }

  trackLocal(_index: number, local: ResponseLocal): string {
    return local.idLocal;
  }

  private review(local: ResponseLocal, action: 'approve' | 'reject', reason = ''): void {
    if (this.processingId) return;

    this.processingId = local.idLocal;
    this.errorMessage = '';
    this.successMessage = '';
    const request = action === 'approve'
      ? this.localesApi.aprobarLocalAdmin(local.idLocal)
      : this.localesApi.rechazarLocalAdmin(local.idLocal, reason);
    this.subscriptions.add(
      request.pipe(finalize(() => this.processingId = '')).subscribe({
        next: (reviewedLocal) => {
          const expectedState = action === 'approve' ? 'ACTIVO' : 'RECHAZADO';
          if (reviewedLocal.estado !== expectedState) {
            this.errorMessage = 'El backend no confirmó el cambio de estado del local.';
            this.loadPendingLocals();
            return;
          }
          this.successMessage = action === 'approve'
            ? `“${local.nombre}” fue aprobado y ya está en el catálogo público.`
            : `“${local.nombre}” fue rechazado; el propietario verá el motivo.`;
          this.loadPendingLocals();
        },
        error: () => this.errorMessage = 'No se pudo revisar el local. Es posible que ya haya sido procesado.'
      })
    );
  }
}
