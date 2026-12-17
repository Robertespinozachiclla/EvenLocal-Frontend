import { CurrencyPipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FichaServicio } from '../api/models/models';

@Component({
  selector: 'app-service-details',
  imports: [CurrencyPipe],
  template: `
    @if (ficha.precioPorPersona != null || ficha.duracionHoras != null) {
      <p class="service-terms">
        @if (ficha.precioPorPersona != null) {
          <span>{{ ficha.precioPorPersona | currency:'PEN':'S/ ' }} por persona</span>
        }
        @if (ficha.duracionHoras != null) {
          <span>{{ formatDuration(ficha.duracionHoras) }} de servicio</span>
        }
      </p>
    }
    @if (ficha.secciones?.length) {
      <dl>
        @for (seccion of ficha.secciones; track $index) {
          <dt>{{ seccion.titulo }}</dt><dd>{{ seccion.detalle }}</dd>
        }
      </dl>
    }
    @if (ficha.botellas?.length) {
      <h4>Opciones por botella</h4>
      <ul>
        @for (botella of ficha.botellas; track $index) {
          <li>
            {{ botella.nombre }}
            @if (botella.precio != null) { <strong>{{ botella.precio | currency:'PEN':'S/ ' }}</strong> }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: block; margin-top: 12px; color: #435b61; font-size: .9rem; }
    .service-terms { display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 0 0 10px; font-weight: 700; }
    dl { margin: 0; }
    dt, h4 { margin: 8px 0 4px; color: #173c40; font-weight: 700; }
    dd { margin: 0 0 9px; white-space: pre-line; overflow-wrap: anywhere; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; justify-content: space-between; gap: 8px; padding: 5px 0; border-bottom: 1px solid #dce8e5; }
    li strong { white-space: nowrap; }
  `
})
export class ServiceDetailsComponent {
  @Input({ required: true }) ficha!: FichaServicio;

  formatDuration(hours: number): string {
    const total = Math.max(1, Math.round(hours * 60));
    const wholeHours = Math.floor(total / 60);
    const minutes = total % 60;
    return [wholeHours ? `${wholeHours} h` : '', minutes ? `${minutes} min` : ''].filter(Boolean).join(' ');
  }
}
