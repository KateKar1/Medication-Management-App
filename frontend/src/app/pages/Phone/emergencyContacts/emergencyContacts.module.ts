import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmergencyContactsComponent } from './emergencyContacts.component';
import { EmergencyContactsRoutingModule } from './emergencyContacts-routing.module';

@NgModule({
  declarations: [
    EmergencyContactsComponent
  ],
  imports: [
    CommonModule,
    EmergencyContactsRoutingModule
  ]
})
export class EmergencyContactsModule { }
