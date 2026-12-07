import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Persona1FolderRoutingModule } from './persona1folder-routing.module';
import { Persona1FolderComponent } from './persona1folder.component';
import { SafetyMonitorService } from './safety-monitor.service';

@NgModule({
  declarations: [Persona1FolderComponent],
  imports: [CommonModule, Persona1FolderRoutingModule],
  providers: [
    SafetyMonitorService, 
  ],
})
export class Persona1FolderModule {}
