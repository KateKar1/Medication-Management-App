import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AddMedication3Component } from './addMedication3.component';

const routes: Routes = [
  { path: '', component: AddMedication3Component }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AddMedication3RoutingModule {}
