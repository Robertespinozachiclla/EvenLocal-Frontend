import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild, ViewEncapsulation } from '@angular/core';
import { LatLng, LatLngTuple, LeafletMouseEvent, Map, Marker, divIcon, map, marker, tileLayer } from 'leaflet';

export interface LocalCoordinates {
  latitud: number;
  longitud: number;
}

@Component({
  selector: 'app-location-picker',
  template: `
    <div #canvas class="evenloc-location-canvas" role="region" aria-label="Mapa para marcar el local"></div>
    <div class="evenloc-location-actions">
      <button type="button" class="panel-button" (click)="markCenter()">Marcar centro del mapa</button>
      @if (point) {
        <button type="button" class="panel-button" (click)="coordinatesChange.emit(null)">Quitar marcador</button>
      }
      <span role="status">{{ point ? 'Ubicación marcada. Guarda el local para confirmar.' : 'El local aún no está marcado.' }}</span>
    </div>
  `,
  styles: `
    .evenloc-location-canvas { height: clamp(260px, 42vw, 380px); width: 100%; border-radius: 12px; z-index: 0; background: #edf5f2; }
    .evenloc-location-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 9px; }
    .evenloc-location-pin { display: grid; place-items: center; }
    .evenloc-location-pin span { width: 23px; height: 23px; background: #0f4c5c; border: 2px solid #fff; border-radius: 50% 50% 50% 0; box-shadow: 0 2px 7px #17363e88; transform: rotate(-45deg); }
    .evenloc-location-pin span::after { content: ''; position: absolute; inset: 6px; border-radius: 50%; background: #fff; }
  `,
  encapsulation: ViewEncapsulation.None
})
export class LocationPickerComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() latitud: number | null | undefined;
  @Input() longitud: number | null | undefined;
  @Output() coordinatesChange = new EventEmitter<LocalCoordinates | null>();
  @ViewChild('canvas', { static: true }) private canvas!: ElementRef<HTMLDivElement>;

  private map?: Map;
  private pin?: Marker;

  get point(): LatLngTuple | null {
    if (this.latitud == null || this.longitud == null) return null;
    if (Math.abs(this.latitud) > 90 || Math.abs(this.longitud) > 180) return null;
    return [this.latitud, this.longitud];
  }

  ngAfterViewInit(): void {
    const point = this.point;
    this.map = map(this.canvas.nativeElement, { scrollWheelZoom: false, maxZoom: 19 })
      .setView(point ?? [-12.0464, -77.0428], point ? 16 : 12);
    tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);
    this.map.on('click', (event: LeafletMouseEvent) => this.choose(event.latlng));
    this.updatePin();
  }

  ngOnChanges(): void {
    this.updatePin();
    if (this.map && this.point && !this.map.getBounds().contains(this.point)) {
      this.map.panTo(this.point);
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  markCenter(): void {
    if (this.map) this.choose(this.map.getCenter());
  }

  private updatePin(): void {
    if (!this.map) return;
    const point = this.point;
    if (!point) {
      this.pin?.remove();
      this.pin = undefined;
    } else if (this.pin) {
      this.pin.setLatLng(point);
    } else {
      const icon = divIcon({ className: 'evenloc-location-pin', html: '<span aria-hidden="true"></span>',
        iconSize: [30, 30], iconAnchor: [15, 25] });
      this.pin = marker(point, { icon, draggable: true, autoPan: true, title: 'Ubicación del local' }).addTo(this.map);
      this.pin.on('dragend', () => {
        if (this.pin) this.choose(this.pin.getLatLng());
      });
    }
  }

  private choose(position: LatLng): void {
    const { lat, lng } = position.wrap();
    this.coordinatesChange.emit({ latitud: Number(lat.toFixed(6)), longitud: Number(lng.toFixed(6)) });
  }
}
