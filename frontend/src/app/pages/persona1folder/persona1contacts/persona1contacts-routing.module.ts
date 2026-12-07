import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import {  Persona1contactsComponent } from './persona1contacts.component';

const routes: Routes = [
  
  { path: '', component: Persona1contactsComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Persona1contactsRoutingModule {}
