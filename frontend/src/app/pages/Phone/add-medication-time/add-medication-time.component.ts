import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AddMedicationService } from '../../../services/add-medication.service';

type Time = { hour: number; minute: number };

@Component({
  selector: 'app-add-medication-time',
  templateUrl: './add-medication-time.component.html',
  styleUrls: ['./add-medication-time.component.scss']
})
export class AddMedicationTimeComponent implements OnInit {
  activeIndex: number | null = null;
  frequencyMode: 'interval' | 'custom' = 'custom';
  intervalHours = 8;

  timesPerDay = 1;
  reminderTimes: Time[] = [];

  hours = Array.from({ length: 24 }, (_, i) => i);
  minutes = [0, 15, 30, 45];

  constructor(
    private addMedService: AddMedicationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const state = this.addMedService.getState();

    if (state.times && state.times.length > 0) {
      // υπάρχον state → custom mode
      this.frequencyMode = 'custom';

      this.reminderTimes = state.times.map(t => {
        const [h, m] = t.split(':').map(Number);
        return { hour: h, minute: m };
      });

      this.timesPerDay = this.reminderTimes.length;
    } else {
      // default custom state
      this.resetCustomTimes();
    }
  }


     // MODE SWITCHING


  setIntervalMode(): void {
    this.frequencyMode = 'interval';
    this.generateIntervalTimes();
  }

  setCustomMode(): void {
    this.frequencyMode = 'custom';
    this.resetCustomTimes();
  }

  private resetCustomTimes(): void {
    this.reminderTimes = [{ hour: 8, minute: 0 }];
    this.timesPerDay = 1;
  }

// COUNTER

  increaseTimes(): void {
    if (this.timesPerDay >= 5) {
      return;
    }

    this.timesPerDay++;
    this.generateTimes();
  }

  generateTimes(): void {
    this.reminderTimes = [];

    const startHour = 9;
    const endHour = 21;
    const span = endHour - startHour;

    for (let i = 0; i < this.timesPerDay; i++) {
      const hour = Math.round(startHour + (span / (this.timesPerDay - 1 || 1)) * i);
      this.reminderTimes.push({
        hour,
        minute: 0
      });
    }
  }

  decreaseTimes(): void {
    if (this.timesPerDay <= 1) {
      return;
    }

    this.timesPerDay--;
    this.generateTimes();
  }


  // SCROLL PICKER

  onScroll(index: number, type: 'hour' | 'minute', event: any): void {
    const scrollTop = event.target.scrollTop;
    const itemHeight = 44;
    const value = Math.round(scrollTop / itemHeight);

    if (type === 'hour') {
      this.reminderTimes[index].hour = this.hours[value] ?? 0;
    } else {
      this.reminderTimes[index].minute = this.minutes[value] ?? 0;
    }

  }


  // INTERVAL MODE

  generateIntervalTimes(): void {
    this.reminderTimes = [];

    const startHour = 8;
    const interval = this.intervalHours || 1;

    for (let h = startHour; h < 24; h += interval) {
      this.reminderTimes.push({ hour: h, minute: 0 });
    }

    this.timesPerDay = this.reminderTimes.length;
  }

  // NAVIGATION

  saveAndNext(): void {
    const times = this.reminderTimes.map(
      t => `${t.hour.toString().padStart(2, '0')}:${t.minute.toString().padStart(2, '0')}`
    );

    this.addMedService.setTimes(times);
    this.router.navigate(['/add-medication-dosage']);
  }
  formatTime(value: number): string {
    return value.toString().padStart(2, '0');
  }

  normalizeTimes(): void {
    // 1. Sort chronologically
    this.reminderTimes.sort((a, b) => {
      const tA = a.hour * 60 + a.minute;
      const tB = b.hour * 60 + b.minute;
      return tA - tB;
    });

    // 2. Remove exact duplicates (keep first)
    const unique: { hour: number; minute: number }[] = [];
    const seen = new Set<number>();

    for (const time of this.reminderTimes) {
      const key = time.hour * 60 + time.minute;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(time);
      }
    }

    this.reminderTimes = unique;
    this.timesPerDay = this.reminderTimes.length;
  }

  finishEdit(): void {
    this.normalizeTimes();
    this.activeIndex = null;
  }

  goBack(): void {
    this.router.navigate(['/add-medication-days']);
  }
}
