import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AddMedicationService } from '../../../services/add-medication.service';

@Component({
  selector: 'app-add-medication-dosage',
  templateUrl: './add-medication-dosage.component.html',
  styleUrls: ['./add-medication-dosage.component.scss']
})
export class AddMedicationDosageComponent implements OnInit {

  doseAmount = 1;
  doseUnits = ['pill', 'ml', 'drops'];
  doseUnit = 'pill';

  notes = ['Before food', 'After food', 'With water'];
  selectedNote = '';

  constructor(
    private addMedService: AddMedicationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const state = this.addMedService.getState();
    if (!state.name) {
      this.router.navigate(['/add-medication']);
    }
  }

  onDoseUnitChange(unit: string) {
    this.doseUnit = unit;
  }

  saveAndNext() {
    // αν θες αργότερα τα αποθηκεύεις στο service
    this.router.navigate(['/add-medication3']);
  }

  goBack() {
    this.router.navigate(['/add-medication-time']);
  }
}
