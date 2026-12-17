import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { Subscription } from 'rxjs';
import { LocalesApi } from '../../api/modulos/locales.api';
import { HorarioOcupado } from '../../../openapi/client';

type DayStatus = 'free' | 'partial' | 'full' | 'past';
interface CalendarDay {
  date: string;
  number: number;
  status: DayStatus;
  busy: string[];
}

const zone = 'America/Lima';
const hour = 3_600_000;
const day = 24 * hour;
const dateKey = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);
const monthDate = (date: string) => `${date.slice(0, 7)}-01`;
const utcTimestamp = (date: string) => Date.parse(date.length === 10 ? `${date}T00:00:00Z` : `${date}Z`);
const timeLabel = (timestamp: number) => new Date(timestamp).toISOString().slice(11, 16);

@Component({
  selector: 'app-availability-calendar',
  templateUrl: './availability-calendar.component.html',
  styleUrl: './availability-calendar.component.css'
})
export class AvailabilityCalendarComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) localId = '';
  @Input() initialDate = '';
  @Input() refreshVersion = 0;
  @Output() dateSelected = new EventEmitter<string>();

  readonly weekDays = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
  readonly labels: Record<DayStatus, string> = {
    free: 'Disponible', partial: 'Algunas horas ocupadas', full: 'Sin horas disponibles', past: 'Fecha pasada'
  };
  cells: (CalendarDay | null)[] = [];
  selected?: CalendarDay;
  loading = false;
  error = false;

  private month = '';
  private request?: Subscription;

  constructor(private readonly locales: LocalesApi) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['localId'] || changes['initialDate']) {
      const today = this.limaNow().slice(0, 10);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(this.initialDate) && this.initialDate >= today
        && Number.isFinite(utcTimestamp(this.initialDate)) ? this.initialDate : today;
      this.month = monthDate(date);
      this.load(date);
    } else {
      this.load(this.selected?.date);
    }
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  get monthLabel(): string {
    return this.month ? new Intl.DateTimeFormat('es-PE', {
      month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(new Date(`${this.month}T00:00:00Z`)) : '';
  }

  get canGoBack(): boolean {
    return this.month > monthDate(this.limaNow());
  }

  changeMonth(offset: number): void {
    if (offset < 0 && !this.canGoBack) return;
    this.month = this.shiftMonth(offset);
    this.load();
  }

  selectDay(value: CalendarDay): void {
    this.selected = value;
    if (value.status === 'free' || value.status === 'partial') {
      this.dateSelected.emit(value.date);
    }
  }

  load(preferredDate?: string): void {
    if (!this.localId || !this.month) return;
    this.request?.unsubscribe();
    this.loading = true;
    this.error = false;
    this.selected = undefined;
    this.cells = [];
    const nextMonth = this.shiftMonth(1);
    this.request = this.locales.consultarDisponibilidad(this.localId, this.month, nextMonth).subscribe({
      next: (busy) => {
        this.buildDays(nextMonth, busy);
        this.selected = this.cells.find((cell) => cell?.date === preferredDate) ?? undefined;
        this.loading = false;
      },
      error: () => {
        this.error = true;
        this.loading = false;
      }
    });
  }

  private buildDays(nextMonth: string, busy: HorarioOcupado[]): void {
    const start = utcTimestamp(this.month);
    const end = utcTimestamp(nextMonth);
    const now = utcTimestamp(this.limaNow());
    const intervals = busy.map(({ fechaInicio, fechaFin }) => ({
      start: utcTimestamp(fechaInicio), end: utcTimestamp(fechaFin)
    })).sort((a, b) => a.start - b.start);
    this.cells = Array.from({ length: (new Date(start).getUTCDay() + 6) % 7 }, () => null);
    for (let cursor = start; cursor < end; cursor += day) {
      const date = dateKey(cursor);
      const tomorrow = cursor + day;
      const earliest = Math.max(cursor, Math.floor(now / 60_000) * 60_000 + 60_000);
      const busyToday = intervals.filter((value) => value.start < tomorrow && value.end > cursor);
      let availableFrom = earliest;
      let hasFreeHour = false;
      for (const value of busyToday) {
        if (value.start - availableFrom >= hour) hasFreeHour = true;
        availableFrom = Math.max(availableFrom, value.end);
      }
      hasFreeHour ||= tomorrow - availableFrom >= hour;
      const status = tomorrow <= now ? 'past' : !hasFreeHour ? 'full' : busyToday.length ? 'partial' : 'free';
      this.cells.push({
        date, number: new Date(cursor).getUTCDate(), status,
        busy: busyToday.map((value) => `${timeLabel(Math.max(value.start, cursor))}–${
          value.end >= tomorrow ? '24:00' : timeLabel(value.end)}`)
      });
    }
  }

  private shiftMonth(offset: number): string {
    const date = new Date(`${this.month}T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + offset);
    return dateKey(date.getTime());
  }

  private limaNow(): string {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).format(new Date()).replace(' ', 'T');
  }
}
