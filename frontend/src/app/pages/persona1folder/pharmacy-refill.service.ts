import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type RefillMethod = 'pickup' | 'delivery';
export type RefillUrgency = 'normal' | 'urgent';

export interface RefillItem {
  key: string;            
  name: string;
  strength: string;
  dailyDosePills: number; 
  quantity: number;     
}

export interface RefillRequest {
  id: string;
  createdAtIso: string;

  pharmacyId: string;
  pharmacyName: string;
  pharmacyLocation: string;

  method: RefillMethod;
  urgency: RefillUrgency;

  items: Array<{
    name: string;
    strength: string;
    quantity: number;
  }>;

  message?: string; 
  status: 'pending'; 
}

@Injectable({ providedIn: 'root' })
export class PharmacyRefillService {
  private readonly subject = new BehaviorSubject<RefillRequest[]>([]);
  readonly refillRequests$ = this.subject.asObservable();

  get snapshot(): RefillRequest[] {
    return this.subject.value;
  }

  addRequest(req: Omit<RefillRequest, 'id' | 'createdAtIso' | 'status'>): void {
    const next: RefillRequest = {
      ...req,
      id: `rr-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      createdAtIso: new Date().toISOString(),
      status: 'pending',
    };

   
    this.subject.next([next, ...this.subject.value]);
  }

  clearAll(): void {
    this.subject.next([]);
  }
}
