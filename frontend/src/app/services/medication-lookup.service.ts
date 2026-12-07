import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class MedicationLookupService {
  private meds: any = {};
  private loaded = false;

  constructor(private http: HttpClient) {}

  load(): Promise<void> {
    if (this.loaded) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      this.http.get('/assets/medications.json')
        .subscribe({
          next: data => {
            console.log('✅ medications loaded');
            this.meds = data;
            this.loaded = true;
            resolve();
          },
          error: err => {
            console.error('❌ failed to load medications', err);
            reject(err);
          }
        });
    });
  }

  find(barcode: string): string | null {
    return this.meds[barcode] || null;
  }

}
