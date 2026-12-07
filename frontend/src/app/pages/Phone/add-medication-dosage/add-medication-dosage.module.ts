import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AddMedicationDosageComponent } from './add-medication-dosage.component';
import { AddMedicationDosageRoutingModule } from './add-medication-dosage-routing.module';

@NgModule({
  declarations: [AddMedicationDosageComponent],
  imports: [
    CommonModule,
    FormsModule,
    AddMedicationDosageRoutingModule
  ]
})
export class AddMedicationDosageModule {}
