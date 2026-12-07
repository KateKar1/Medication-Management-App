import { environment } from '../../../../environments/environment';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AddMedicationService } from '../../../services/add-medication.service';

@Component({
  selector: 'app-add-medication3',
  templateUrl: './addMedication3.component.html',
  styleUrls: ['./addMedication3.component.scss']
})
export class AddMedication3Component implements OnInit {

  medName = '';
  scheduleType: 'everyday' | 'custom' = 'everyday';
  customDays: (number | string)[] = [];
  reminderTimes: string[] = [];

  isLoading = false;

  DAY_MAP: Record<string, number> = {
    SUN: 0,
    MON: 1,
    TUE: 2,
    WED: 3,
    THU: 4,
    FRI: 5,
    SAT: 6
  };
  constructor(
    private addMedService: AddMedicationService,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    const state = this.addMedService.getState();
    //redirect
    if (!state.name) {
      this.router.navigate(['/add-medication']);
      return;
    }

    this.medName = state.name;
    this.scheduleType = state.scheduleType;
    this.customDays = state.customDays;
    this.reminderTimes = state.times;
  }

  goBack() {
    this.router.navigate(['/add-medication-days']);
  }


  confirm() {
    this.isLoading = true;

    const mappedCustomDays =
      this.scheduleType === 'custom'
        ? this.customDays.map(d =>
          typeof d === 'string'
            ? this.DAY_MAP[d.toUpperCase()]
            : d
        )
        : [];

    const payload = {
      name: this.medName,
      scheduleType: this.scheduleType,
      customDays: mappedCustomDays,
      times: this.reminderTimes
    };




    this.http.post(`${environment.host}/api/v1/medications`, payload)
      .subscribe({
        next: () => {
          this.addMedService.reset();
          this.router.navigate(['/homepage']);
        },
        error: (err) => {
          console.error(err);
          alert('Something went wrong');
          this.isLoading = false;
        }
      });
  }

}
