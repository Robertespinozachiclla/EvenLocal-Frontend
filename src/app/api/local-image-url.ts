import { environment } from '../environments/environments';

const uploadedPhotoPath = /^\/local\/publico\/imagen\/[a-f\d-]{36}$/i;

export function isUploadedLocalPhoto(url: string): boolean {
  return uploadedPhotoPath.test(url);
}

export function localImageUrl(url: string): string {
  return isUploadedLocalPhoto(url) ? `${environment.apiUrl}${url}` : url;
}
