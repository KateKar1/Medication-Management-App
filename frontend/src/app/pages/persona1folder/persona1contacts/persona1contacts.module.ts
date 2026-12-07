import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Persona1contactsRoutingModule } from './persona1contacts-routing.module';
import {  Persona1contactsComponent } from './persona1contacts.component';

@NgModule({
  declarations: [
    Persona1contactsComponent
  ],
  imports: [
    CommonModule,
    Persona1contactsRoutingModule
  ]
})
export class Persona1contactsModule { }