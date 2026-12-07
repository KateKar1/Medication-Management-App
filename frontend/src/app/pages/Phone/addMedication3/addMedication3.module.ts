import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

import { AddMedication3Component } from './addMedication3.component';
import { AddMedication3RoutingModule } from './addMedication3-routing.module';

@NgModule({
  declarations: [
    AddMedication3Component
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    AddMedication3RoutingModule
  ]
})
export class AddMedication3Module { }
