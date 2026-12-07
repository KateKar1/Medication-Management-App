import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AddMedicationComponent } from './addMedication.component';
import { AddMedicationRoutingModule } from './addMedication-routing.module';

import { CameraOverlayComponent } from '../camera-overlay/camera-overlay.component';

@NgModule({
  declarations: [
    AddMedicationComponent,
    CameraOverlayComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    AddMedicationRoutingModule
  ]
})
export class AddMedicationModule {}

