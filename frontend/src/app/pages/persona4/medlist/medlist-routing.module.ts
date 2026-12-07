import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MedlistComponent } from './medlist.component';

const routes: Routes = [
  // this module is already lazy-loaded by AppRouting
  // so here we only define the *internal* path:
  { path: '', component: MedlistComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MedlistRoutingModule {}
