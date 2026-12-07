import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AddMedicationDaysComponent } from './add-medication-days.component';

const routes: Routes = [
  { path: '', component: AddMedicationDaysComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AddMedicationDaysRoutingModule {}
