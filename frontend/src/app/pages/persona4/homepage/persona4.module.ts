import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Persona4RoutingModule } from './persona4-routing.module';
import { Persona4Component } from './persona4.component';

@NgModule({
  declarations: [
    Persona4Component
  ],
  imports: [
    CommonModule,
    Persona4RoutingModule
  ]
})
export class Persona4Module { }