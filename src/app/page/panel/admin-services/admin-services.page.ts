import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, Subscription } from 'rxjs';
import { ServiciosApi } from '../../../api/modulos/servicios.api';
import { BotellaServicio, CategoriaServicio, RequestServicio, ResponseServicio, SeccionServicio } from '../../../api/models/models';
import { ServiceDetailsComponent } from '../../../layout/service-details.component';

const categories: { value: CategoriaServicio; label: string }[] = [
  { value: 'CATERING', label: 'Catering' },
  { value: 'BARRA', label: 'Barra libre' },
  { value: 'COMPLEMENTO', label: 'Complementos' },
  { value: 'GENERAL', label: 'Otros servicios' }
];

@Component({
  selector: 'app-admin-services-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ServiceDetailsComponent],
  templateUrl: './admin-services.page.html',
  styleUrl: './admin-services.page.css'
})
export class AdminServicesPage implements OnInit, OnDestroy {
  @ViewChild('serviceName') set serviceName(input: ElementRef<HTMLInputElement> | undefined) {
    input?.nativeElement.focus();
  }

  services: ResponseServicio[] = [];
  form: RequestServicio = { nombre: '', descripcion: '' };
  editingId = '';
  formOpen = false;
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  readonly categories = categories;
  categoryFilter: CategoriaServicio | 'ALL' = 'ALL';
  category: CategoriaServicio = 'GENERAL';
  pricePerPerson: number | null = null;
  duration: number | null = null;
  sections: SeccionServicio[] = [];
  bottles: BotellaServicio[] = [];

  private readonly subscriptions = new Subscription();

  constructor(private readonly serviciosApi: ServiciosApi) {}

  ngOnInit(): void {
    this.loadServices();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadServices(): void {
    this.loading = true;
    this.errorMessage = '';
    this.subscriptions.add(
      this.serviciosApi.listarServiciosPublicos().pipe(
        finalize(() => this.loading = false)
      ).subscribe({
        next: (services) => this.services = services,
        error: () => this.errorMessage = 'No se pudo cargar el catálogo de servicios.'
      })
    );
  }

  startNew(): void {
    this.form = { nombre: '', descripcion: '' };
    this.category = this.categoryFilter === 'ALL' ? 'GENERAL' : this.categoryFilter;
    this.pricePerPerson = null;
    this.duration = null;
    this.sections = [];
    this.bottles = [];
    this.editingId = '';
    this.formOpen = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  edit(service: ResponseServicio): void {
    this.form = { nombre: service.nombre, descripcion: service.descripcion ?? '' };
    this.category = service.ficha?.categoria ?? 'GENERAL';
    this.pricePerPerson = service.ficha?.precioPorPersona ?? null;
    this.duration = service.ficha?.duracionHoras ?? null;
    this.sections = (service.ficha?.secciones ?? []).map((section) => ({ ...section }));
    this.bottles = (service.ficha?.botellas ?? []).map((bottle) => ({ ...bottle }));
    this.editingId = service.idServicio;
    this.formOpen = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancel(): void {
    this.formOpen = false;
    this.editingId = '';
  }

  servicesIn(category: CategoriaServicio): ResponseServicio[] {
    return this.services.filter((service) => (service.ficha?.categoria ?? 'GENERAL') === category)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  addSection(): void {
    if (this.sections.length < 24) this.sections.push({ titulo: '', detalle: '' });
  }

  addBottle(): void {
    if (this.bottles.length < 40) this.bottles.push({ nombre: '', precio: null });
  }

  save(): void {
    if (this.saving) return;
    if (!this.form.nombre.trim()) {
      this.errorMessage = 'Ingresa el nombre del servicio.';
      return;
    }

    const wasEditing = Boolean(this.editingId);
    const secciones = this.sections.map(({ titulo, detalle }) => ({ titulo: titulo.trim(), detalle: detalle.trim() }))
      .filter(({ titulo, detalle }) => titulo || detalle);
    const botellas = this.category === 'BARRA'
      ? this.bottles.map(({ nombre, precio }) => ({ nombre: nombre.trim(), precio: precio ?? null }))
        .filter(({ nombre, precio }) => nombre || precio != null)
      : [];
    if (secciones.some(({ titulo, detalle }) => !titulo || !detalle)
        || botellas.some(({ nombre }) => !nombre)) {
      this.errorMessage = 'Completa el título y el detalle de cada apartado y el nombre de cada botella.';
      return;
    }
    if ([this.pricePerPerson, this.duration, ...botellas.map(({ precio }) => precio)].some(
      (value) => value != null && (!Number.isFinite(value) || value <= 0))) {
      this.errorMessage = 'Los precios y la duración deben ser mayores que cero.';
      return;
    }
    const payload: RequestServicio = {
      nombre: this.form.nombre.trim(),
      descripcion: this.form.descripcion?.trim() || null,
      ficha: {
        categoria: this.category, precioPorPersona: this.pricePerPerson, duracionHoras: this.duration, secciones, botellas
      }
    };
    const request = wasEditing
      ? this.serviciosApi.actualizarServicioAdmin(this.editingId, payload)
      : this.serviciosApi.registrarServicioAdmin(payload);
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.subscriptions.add(
      request.pipe(finalize(() => this.saving = false)).subscribe({
        next: () => {
          this.formOpen = false;
          this.editingId = '';
          this.successMessage = wasEditing ? 'El servicio se actualizó.' : 'El servicio se agregó al catálogo.';
          this.loadServices();
        },
        error: (error: { messages?: string[] }) => {
          this.errorMessage = error?.messages?.join(' ') || 'No se pudo guardar el servicio.';
        }
      })
    );
  }
}
