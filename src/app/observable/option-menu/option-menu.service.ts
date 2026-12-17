import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { FiltroBusquedaLocal } from '../../api/models/models';

const FAVORITES_KEY = 'reserva_espacios_favorites';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

@Injectable({
  providedIn: 'root'
})
export class OptionMenuService {
  private readonly sidebarOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly searchFilterSubject = new BehaviorSubject<FiltroBusquedaLocal>({});
  private readonly favoritesSubject = new BehaviorSubject<string[]>(this.readFavorites());
  private readonly toastSubject = new BehaviorSubject<ToastMessage | null>(null);

  readonly sidebarOpen$ = this.sidebarOpenSubject.asObservable();
  readonly searchFilter$ = this.searchFilterSubject.asObservable();
  readonly favorites$ = this.favoritesSubject.asObservable();
  readonly toast$ = this.toastSubject.asObservable();

  private toastCounter = 0;

  toggleSidebar(force?: boolean): void {
    const next = typeof force === 'boolean' ? force : !this.sidebarOpenSubject.value;
    this.sidebarOpenSubject.next(next);
  }

  setSearchFilter(filter: FiltroBusquedaLocal): void {
    this.searchFilterSubject.next({ ...filter });
  }

  get currentFilter(): FiltroBusquedaLocal {
    return this.searchFilterSubject.value;
  }

  toggleFavorite(idLocal: string): void {
    const current = new Set(this.favoritesSubject.value);
    if (current.has(idLocal)) {
      current.delete(idLocal);
      this.notify('info', 'Local eliminado de favoritos.');
    } else {
      current.add(idLocal);
      this.notify('success', 'Local guardado en favoritos.');
    }
    const updated = Array.from(current);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
    this.favoritesSubject.next(updated);
  }

  isFavorite(idLocal: string): boolean {
    return this.favoritesSubject.value.includes(idLocal);
  }

  notify(type: ToastMessage['type'], text: string): void {
    this.toastCounter += 1;
    this.toastSubject.next({ id: this.toastCounter, type, text });
  }

  clearToast(): void {
    this.toastSubject.next(null);
  }

  private readFavorites(): string[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }
}