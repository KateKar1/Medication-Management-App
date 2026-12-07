import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';

import { Persona3RoutingModule } from './persona3-routing.module';
import { Persona3Component } from './persona3.component';

@NgModule({
  declarations: [
    Persona3Component
  ],
  imports: [
    CommonModule,
    HttpClientModule,
    Persona3RoutingModule
  ]
})
export class Persona3Module {}
