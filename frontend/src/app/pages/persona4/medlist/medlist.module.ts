import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MedlistRoutingModule } from './medlist-routing.module';
import { MedlistComponent } from './medlist.component';

@NgModule({
  declarations: [
    MedlistComponent
  ],
  imports: [
    CommonModule,
    MedlistRoutingModule
  ]
})
export class MedlistModule { }