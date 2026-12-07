import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona1reportComponent } from './persona1report.component';

const routes: Routes = [
  
  { path: '', component: Persona1reportComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class Persona1reportRoutingModule {}
