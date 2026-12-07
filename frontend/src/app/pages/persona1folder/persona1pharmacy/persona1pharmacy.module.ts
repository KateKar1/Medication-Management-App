import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Persona1pharmacyRoutingModule } from './persona1pharmacy-routing.module';
import { Persona1pharmacyComponent } from './persona1pharmacy.component';

@NgModule({
  declarations: [
    Persona1pharmacyComponent
  ],
  imports: [
    CommonModule,
    Persona1pharmacyRoutingModule
  ]
})
export class Persona1pharmacyModule { }
