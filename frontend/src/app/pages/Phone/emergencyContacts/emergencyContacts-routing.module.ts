import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EmergencyContactsComponent } from './emergencyContacts.component';

const routes: Routes = [
  {
    path: '',
    component: EmergencyContactsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class EmergencyContactsRoutingModule { }
