import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AddMedicationService } from '../../../services/add-medication.service';
import { MedicationLookupService } from '../../../services/medication-lookup.service';

@Component({
  selector: 'app-add-medication',
  templateUrl: './addMedication.component.html',
  styleUrls: ['./addMedication.component.scss']
})
export class AddMedicationComponent {

// Search
  searchTerm = '';
  suggestions: string[] = [];

  globalMeds: string[] = [
    'Augmentin', 'Auralgan', 'Aubagio', 'Austedo', 'Ventolin',
    'Aspirin', 'Nurofen', 'Panadol', 'Claritin', 'Advil',
    'Tylenol', 'Lipitor', 'Crestor', 'Amoxicillin', 'Metformin',
    'Omeprazole', 'Zyrtec', 'Colace'
  ];

  selectedMedication: string | null = null;
  mode: 'manual' | 'import' = 'manual';

  constructor(
    private addMedService: AddMedicationService,
    private lookup: MedicationLookupService,
    private router: Router
  ) {
    this.lookup.load();
  }

  // Search logic

  updateSuggestions() {
    if (!this.searchTerm) {
      this.suggestions = [];
      return;
    }

    this.suggestions = this.globalMeds.filter(med =>
      med.toLowerCase().startsWith(this.searchTerm.toLowerCase())
    );
  }

  selectSuggestion(med: string) {
    this.searchTerm = med;
    this.selectedMedication = med;
    this.suggestions = [];

    // αποθήκευση ονόματος
    this.addMedService.setName(med);
  }

  // Navigation

  goNext() {
    if (!this.selectedMedication) {
      alert('Please select a medication');
      return;
    }

    // default values
    this.addMedService.setScheduleType('everyday');
    this.addMedService.setTimes(['08:00']);
    this.addMedService.setCustomDays([]);

    // mock prescription
    if (this.mode === 'import') {
      this.addMedService.update({
        times: ['08:00', '20:00'],
        doseAmount: 1,
        doseUnit: 'pill',
        note: 'After meal'
      });

      this.router.navigate(['/add-medication3']);
      return;
    }

    // MANUAL MODE
    this.router.navigate(['/add-medication-days']);
  }


  scanning = false;

  startScan() {
    this.scanning = true;
  }

  onBarcodeScanned(code: string) {
    this.scanning = false;

    const cleanCode = code.trim();

    alert('RAW: ' + JSON.stringify(code));
    alert('CLEAN: ' + cleanCode);

    const name = this.lookup.find(cleanCode);

    if (!name) {
      alert('UNKNOWN MEDICATION');
      return;
    }

    this.searchTerm = name;
    this.selectedMedication = name;
    this.addMedService.setName(name);

  }

}

