import { Injectable } from '@angular/core';
import { environment } from '../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class ApiConfiguration {
  rootUrl: string = environment.apiUrl;
}