import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AddMedicationTimeComponent } from './add-medication-time.component';
import { AddMedicationTimeRoutingModule } from './add-medication-time-routing.module';

@NgModule({
  declarations: [
    AddMedicationTimeComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    AddMedicationTimeRoutingModule
  ]
})
export class AddMedicationTimeModule {}
