import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AddMedicationDaysComponent } from './add-medication-days.component';
import { AddMedicationDaysRoutingModule } from './add-medication-days-routing.module';

@NgModule({
  declarations: [AddMedicationDaysComponent],
  imports: [
    CommonModule,
    FormsModule,
    AddMedicationDaysRoutingModule
  ]
})
export class AddMedicationDaysModule {}
