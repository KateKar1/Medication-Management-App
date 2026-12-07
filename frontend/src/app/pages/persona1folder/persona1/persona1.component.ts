import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { MedicationService, Medication } from '../medication.service';
import { SafetyMonitorService } from '../safety-monitor.service';

interface UIMedication extends Medication {
  isNext?: boolean;
  removing?: boolean;
}

interface CalendarDay {
  dayNumber: number;
  weekdayShort: string;
  isToday: boolean;
}

@Component({
  selector: 'app-persona1',
  templateUrl: './persona1.component.html',
  styleUrls: ['./persona1.component.scss'],
})
export class Persona1Component implements OnInit, OnDestroy {
  // time / date
  currentTime = '';
  currentDayLine1 = '';
  currentDayLine2 = '';

  calendarDays: CalendarDay[] = [];

  // medications
  medications: UIMedication[] = [];
  nextMedication: Medication | null = null;

  showPostponePanel = false;

  // safety UI state
  safetyEnabled = false;
  safetyModalOpen = false;
  safetyBusy = false;
  safetyError = '';

  private sub = new Subscription();

  constructor(
    private medService: MedicationService,
    private safety: SafetyMonitorService
  ) {}

  ngOnInit(): void {
    this.updateNow();
    this.sub.add(interval(30_000).subscribe(() => this.updateNow()));

    this.sub.add(
      this.medService.medications$.subscribe((meds) => {
        const next = this.medService.getNextMedication();
        this.nextMedication = next;

        this.medications = meds
          .filter((m) => m.status !== 'taken' && m.status !== 'missed')
          .sort((a, b) => this.timeToMinutes(a.time) - this.timeToMinutes(b.time))
          .map((m) => ({
            ...m,
            isNext: !!next && m.id === next.id,
            removing: false,
          }));

        if (!next) this.showPostponePanel = false;
      })
    );

    
    this.sub.add(
      this.safety.running$.subscribe((running) => (this.safetyEnabled = running))
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  /* ========= time / date / calendar ========= */

  private updateNow(): void {
    const now = new Date();

    this.currentTime = now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });

    this.currentDayLine1 = now.toLocaleDateString('en-US', { weekday: 'long' });
    this.currentDayLine2 = now.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
    });

    this.buildCalendar(now);
  }

  private buildCalendar(today: Date): void {
    this.calendarDays = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);

      this.calendarDays.push({
        dayNumber: d.getDate(),
        weekdayShort: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
        isToday: i === 0,
      });
    }
  }

  private timeToMinutes(t: string): number {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }

  /* ========= actions for current (next) dose ========= */

  onConfirm(): void {
    if (!this.nextMedication) return;

    const card = this.medications.find((m) => m.id === this.nextMedication!.id);
    if (card) card.removing = true;

    setTimeout(() => {
      this.medService.confirmNextDose();
      this.showPostponePanel = false;
    }, 300);
  }

  onPostponeClick(): void {
    if (!this.nextMedication) return;
    this.showPostponePanel = !this.showPostponePanel;
  }

  postpone(minutes: number): void {
    if (!this.nextMedication) return;
    this.medService.postponeNextDose(minutes);
    this.showPostponePanel = false;
  }

  miss(): void {
    if (!this.nextMedication) return;

    const card = this.medications.find((m) => m.id === this.nextMedication!.id);
    if (card) card.removing = true;

    setTimeout(() => {
      this.medService.missNextDose();
      this.showPostponePanel = false;
    }, 300);
  }

  closePostponePanel(): void {
    this.showPostponePanel = false;
  }

  /* ========= SAFETY ========= */

  openSafety(): void {
    this.safetyError = '';
    this.safetyModalOpen = true;
  }

  closeSafety(): void {
    this.safetyModalOpen = false;
    this.safetyError = '';
    this.safetyBusy = false;
  }

  async enableSafety(): Promise<void> {
    this.safetyError = '';
    this.safetyBusy = true;

    try {
      await this.safety.start(); 
      this.safetyModalOpen = false;
    } catch (e) {
      console.error(e);
      this.safetyError =
        'Could not enable safety monitor. Please allow camera permission and try again. (Also ensure HTTPS/localhost.)';
    } finally {
      this.safetyBusy = false;
    }
  }

  async disableSafety(): Promise<void> {
    try {
      this.safety.stop();
      this.safetyModalOpen = false;
    } catch (e) {
      console.error(e);
      this.safetyError = 'Could not disable safety monitor.';
    }
  }
}
