import { HttpClient } from '@angular/common/http';
import { Directive, HostBinding, Injector, Input, OnChanges, OnDestroy, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { isUploadedLocalPhoto, localImageUrl } from '../api/local-image-url';

@Directive({ selector: 'img[appPanelPhoto]' })
export class PanelPhotoDirective implements OnChanges, OnDestroy {
  @Input() appPanelPhoto: string | null | undefined;
  @HostBinding('attr.src') src: string | null = null;

  private readonly injector = inject(Injector);
  private request?: Subscription;
  private objectUrl?: string;

  ngOnChanges(): void {
    this.ngOnDestroy();
    const photo = this.appPanelPhoto;
    if (!photo || !isUploadedLocalPhoto(photo)) {
      this.src = photo || null;
      return;
    }

    this.src = null;
    this.request = this.injector.get(HttpClient).get(localImageUrl(photo), { responseType: 'blob' }).subscribe({
      next: (blob) => {
        this.objectUrl = URL.createObjectURL(blob);
        this.src = this.objectUrl;
      },
      error: () => this.src = null
    });
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
  }
}
