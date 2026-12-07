import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Persona1reportRoutingModule } from './persona1report-routing.module';
import { Persona1reportComponent } from './persona1report.component';

@NgModule({
  declarations: [
    Persona1reportComponent
  ],
  imports: [
    CommonModule,
    Persona1reportRoutingModule
  ]
})
export class Persona1reportModule { }
