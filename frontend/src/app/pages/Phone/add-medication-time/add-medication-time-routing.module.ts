import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AddMedicationTimeComponent } from './add-medication-time.component';

const routes: Routes = [
  {
    path: '',
    component: AddMedicationTimeComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AddMedicationTimeRoutingModule {}
