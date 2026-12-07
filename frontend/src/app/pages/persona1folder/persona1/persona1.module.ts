import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Persona1RoutingModule } from './persona1-routing.module';
import { Persona1Component } from './persona1.component';

@NgModule({
  declarations: [Persona1Component],
  imports: [CommonModule, Persona1RoutingModule],
  
})
export class Persona1Module {}
