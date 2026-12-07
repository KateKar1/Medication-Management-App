import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Persona1doctorsRoutingModule } from './persona1doctors-routing.module';
import { Persona1doctorsComponent } from './persona1doctors.component';

@NgModule({
  declarations: [
    Persona1doctorsComponent
  ],
  imports: [
    CommonModule,
    Persona1doctorsRoutingModule
  ]
})
export class Persona1doctorsModule { }