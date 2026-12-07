import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Persona1doctorsComponent } from './persona1doctors.component';

const routes: Routes = [
  
  { path: ':id', component: Persona1doctorsComponent },

  
  { path: '', component: Persona1doctorsComponent, pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class Persona1doctorsRoutingModule {}
