import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona3Component } from './persona3.component';

const routes: Routes = [
  
  { path: '', component: Persona3Component }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Persona3RoutingModule {}
