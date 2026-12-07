import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TodayService {

  private API = `${environment.host}/api/v1`;

  constructor(private http: HttpClient) {}

  // GET doses για συγκεκριμένη μέρα
  getDoses(date: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.API}/doses`, {
      params: { date }
    });
  }

  takeDose(doseId: string) {
    return this.http.post(`${this.API}/doses/${doseId}/take`, {});
  }

  postponeDose(doseId: string, minutes: number) {
    return this.http.post(`${this.API}/doses/${doseId}/postpone`, {
      minutes
    });
  }



}
