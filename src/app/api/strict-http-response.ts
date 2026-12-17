import { HttpHeaders, HttpResponse } from '@angular/common/http';

export interface StrictHttpResponse<T> {
  readonly body: T;
  readonly status: number;
  readonly statusText: string;
  readonly headers: HttpHeaders;
  readonly raw: HttpResponse<T>;
}