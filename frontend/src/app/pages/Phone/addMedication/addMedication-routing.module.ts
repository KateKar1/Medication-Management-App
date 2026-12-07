import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AddMedicationComponent } from './addMedication.component';

const routes: Routes = [
  { path: '', component: AddMedicationComponent }
];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AddMedicationRoutingModule { }
