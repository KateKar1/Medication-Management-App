import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmergencyComponent } from './emergency.component';
import { EmergencyRoutingModule } from './emergency-routing.module';

@NgModule({
  declarations: [EmergencyComponent],
  imports: [CommonModule, EmergencyRoutingModule],
})
export class EmergencyModule {}
