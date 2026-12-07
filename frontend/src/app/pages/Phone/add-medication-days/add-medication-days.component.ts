import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AddMedicationService } from '../../../services/add-medication.service';

@Component({
  selector: 'app-add-medication-days',
  templateUrl: './add-medication-days.component.html',
  styleUrls: ['./add-medication-days.component.scss']
})
export class AddMedicationDaysComponent implements OnInit {

  daysOption: 'everyday' | 'custom' = 'everyday';
  selectedDays: string[] = [];

  weekDays: string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  constructor(
    private addMedService: AddMedicationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const state = this.addMedService.getState();
    this.daysOption = state.scheduleType;
    this.selectedDays = [...state.customDays.map(String)];
  }

  setDays(option: 'everyday' | 'custom') {
    this.daysOption = option;
    if (option === 'everyday') {
      this.selectedDays = [];
    }
  }

  toggleDay(day: string) {
    if (this.selectedDays.includes(day)) {
      this.selectedDays = this.selectedDays.filter(d => d !== day);
    } else {
      this.selectedDays.push(day);
    }
  }

  goNext() {
    this.addMedService.setScheduleType(this.daysOption);
    this.addMedService.setCustomDays(
      this.daysOption === 'custom' ? this.selectedDays.map(d => d as any) : []
    );

    this.router.navigate(['/add-medication-time']);
  }

  goBack() {
    this.router.navigate(['/add-medication']);
  }
}
