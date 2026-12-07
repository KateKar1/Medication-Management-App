import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AddMedicationDosageComponent } from './add-medication-dosage.component';

const routes: Routes = [
  {
    path: '',
    component: AddMedicationDosageComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AddMedicationDosageRoutingModule {}
