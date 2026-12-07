import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AddMedicationService {

  private state = {
    // basic info
    name: '',

    // days
    scheduleType: 'everyday' as 'everyday' | 'custom',
    customDays: [] as number[],

    // time & frequency
    times: ['08:00'],
    frequencyMode: 'specific' as 'specific' | 'interval',
    intervalHours: 6,

    // dosage
    doseAmount: 1,
    doseUnit: 'pill' as 'pill' | 'mg' | 'ml',
    note: ''
  };

  /* ========= EXISTING SETTERS (ΔΕΝ ΤΑ ΠΕΙΡΑΖΟΥΜΕ) ========= */

  setName(name: string) {
    this.state.name = name;
  }

  setScheduleType(type: 'everyday' | 'custom') {
    this.state.scheduleType = type;
  }

  setTimes(times: string[]) {
    this.state.times = times;
  }

  setCustomDays(days: number[]) {
    this.state.customDays = days;
  }

  /* ========= NEW GENERIC UPDATE (για wizard pages) ========= */

  update(partial: Partial<typeof this.state>) {
    this.state = { ...this.state, ...partial };
  }

  /* ========= GETTERS ========= */

  getState() {
    return { ...this.state }; // προστασία από accidental mutation
  }

  /* ========= RESET ========= */

  reset() {
    this.state = {
      name: '',
      scheduleType: 'everyday',
      customDays: [],
      times: ['08:00'],
      frequencyMode: 'specific',
      intervalHours: 6,
      doseAmount: 1,
      doseUnit: 'pill',
      note: ''
    };
  }
}
