import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona1Component } from './persona1.component';

const routes: Routes = [
 
  { path: '', component: Persona1Component }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Persona1RoutingModule {}
