import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona4Component } from './persona4.component';

const routes: Routes = [
  // this module is already lazy-loaded by AppRouting
  // so here we only define the *internal* path:
  { path: '', component: Persona4Component }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Persona4RoutingModule {}
