import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type DoseStatus = 'scheduled' | 'taken' | 'missed';

export interface Medication {
  id: number;
  name: string;
  pills: number;
  strength: string;   
  time: string;       
  status: DoseStatus;
  takenAt?: Date;
}

export interface HistoryEntry {
  dateIso: string;    
  time: string;       
  medText: string;    
  statusText: string; 
}

@Injectable({ providedIn: 'root' })
export class MedicationService {



  private readonly initialMedications: Medication[] = [
    {
      id: 1,
      name: 'ACE inhibitors',
      pills: 2,
      strength: '5 mg',
      time: '08:00',
      status: 'scheduled' as DoseStatus
    },
    {
      id: 2,
      name: 'Beta blockers',
      pills: 1,
      strength: '10 mg',
      time: '12:00',
      status: 'scheduled' as DoseStatus
    },
    {
      id: 3,
      name: 'Diuretics',
      pills: 1,
      strength: '20 mg',
      time: '18:00',
      status: 'scheduled' as DoseStatus
    },
    {
      id: 4,
      name: 'ARB',
      pills: 1,
      strength: '10 mg',
      time: '22:00',
      status: 'scheduled' as DoseStatus
    }
  ];

  // Example seeded history (previous day)
  private readonly initialHistory: HistoryEntry[] = [
    {
      dateIso: '2025-10-08',
      time: '08:00',
      medText: 'ACE inhibitors 5 mg',
      statusText: 'Taken (08:05)'
    },
    {
      dateIso: '2025-10-08',
      time: '12:00',
      medText: 'Beta blockers 10 mg',
      statusText: 'Taken (12:10)'
    },
    {
      dateIso: '2025-10-08',
      time: '18:00',
      medText: 'Diuretics 20 mg',
      statusText: 'Skipped'
    },
    {
      dateIso: '2025-10-08',
      time: '22:00',
      medText: 'ARB 10 mg',
      statusText: 'Taken (22:15)'
    }
  ];

  /* ===== STATE ===== */

  private medicationsSubject = new BehaviorSubject<Medication[]>([...this.initialMedications]);
  medications$ = this.medicationsSubject.asObservable();

  private historySubject = new BehaviorSubject<HistoryEntry[]>([...this.initialHistory]);
  history$ = this.historySubject.asObservable();

  private get meds(): Medication[] {
    return this.medicationsSubject.value;
  }

  /* ===== NEXT MEDICATION ===== */

  getNextMedication(): Medication | null {
    const pending = this.meds
      .filter(m => m.status === 'scheduled')
      .sort((a, b) => this.timeToMinutes(a.time) - this.timeToMinutes(b.time));

    return pending.length ? pending[0] : null;
  }

  /* ===== ACTIONS ON NEXT DOSE ===== */

  confirmNextDose(): void {
    const next = this.getNextMedication();
    if (!next) { return; }

    const now = new Date();

    const updated: Medication[] = this.meds.map(m =>
      m.id === next.id
        ? {
            ...m,
            status: 'taken' as DoseStatus,
            takenAt: now
          }
        : m
    );

    this.medicationsSubject.next(updated);
    this.appendHistoryEntry(next, 'taken', now);
  }

  missNextDose(): void {
    const next = this.getNextMedication();
    if (!next) { return; }

    const updated: Medication[] = this.meds.map(m =>
      m.id === next.id
        ? {
            ...m,
            status: 'missed' as DoseStatus
          }
        : m
    );

    this.medicationsSubject.next(updated);
    this.appendHistoryEntry(next, 'missed');
  }

  postponeNextDose(minutes: number): void {
    const next = this.getNextMedication();
    if (!next) { return; }

    const newTime = this.minutesToTime(this.timeToMinutes(next.time) + minutes);

    const updated: Medication[] = this.meds.map(m =>
      m.id === next.id
        ? {
            ...m,
            time: newTime,
            status: 'scheduled' as DoseStatus
          }
        : m
    );

    this.medicationsSubject.next(updated);
    this.appendHistoryEntry(next, 'postponed', undefined, minutes);
  }

  /* ===== HISTORY GROUPING FOR REPORT PAGE ===== */

  getHistoryGroupedByDate(): { dateIso: string; displayDate: string; entries: HistoryEntry[] }[] {
    const map = new Map<string, HistoryEntry[]>();

    for (const entry of this.historySubject.value) {
      if (!map.has(entry.dateIso)) {
        map.set(entry.dateIso, []);
      }
      map.get(entry.dateIso)!.push(entry);
    }

    const dates = Array.from(map.keys()).sort((a, b) => (a < b ? 1 : -1));

    return dates.map(dateIso => {
      const entries = map.get(dateIso)!;
      entries.sort((a, b) => this.timeToMinutes(a.time) - this.timeToMinutes(b.time));

      const displayDate = new Date(dateIso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      return { dateIso, displayDate, entries };
    });
  }

  /* ===== INTERNAL HELPERS ===== */

  private appendHistoryEntry(
    med: Medication,
    action: 'taken' | 'missed' | 'postponed',
    at?: Date,
    postponedByMinutes?: number
  ): void {
    const todayIso = this.todayIsoString();

    let statusText = '';
    if (action === 'taken') {
      const t = at ?? new Date();
      const timeLabel = t.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
      });
      statusText = `Taken (${timeLabel})`;
    } else if (action === 'missed') {
      statusText = 'Missed';
    } else if (action === 'postponed') {
      statusText = `Postponed (+${postponedByMinutes} min)`;
    }

    const entry: HistoryEntry = {
      dateIso: todayIso,
      time: med.time,
      medText: `${med.name} ${med.strength}`,
      statusText
    };

    this.historySubject.next([...this.historySubject.value, entry]);
  }

  private todayIsoString(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private timeToMinutes(t: string): number {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }

  private minutesToTime(total: number): string {
    const minutesInDay = 24 * 60;
    total = (total + minutesInDay) % minutesInDay;
    const h = Math.floor(total / 60);
    const m = total % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }
}

