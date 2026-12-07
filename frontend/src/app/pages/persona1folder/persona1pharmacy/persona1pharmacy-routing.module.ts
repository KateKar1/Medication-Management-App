import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona1pharmacyComponent } from './persona1pharmacy.component';

const routes: Routes = [
  
  { path: ':id', component: Persona1pharmacyComponent },

  
  { path: '', component: Persona1pharmacyComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class Persona1pharmacyRoutingModule {}
