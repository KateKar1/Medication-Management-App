import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { Observable } from 'rxjs';
import { SafetyMonitorService, SafetyVM } from './safety-monitor.service';

@Component({
  selector: 'app-persona1folder',
  templateUrl: './persona1folder.component.html',
  styleUrls: ['./persona1folder.component.scss'],
})
export class Persona1FolderComponent implements AfterViewInit, OnDestroy {
  @ViewChild('videoEl', { static: true }) videoElRef!: ElementRef<HTMLVideoElement>;

  vm$: Observable<SafetyVM>;

  constructor(private safety: SafetyMonitorService) {
    this.vm$ = this.safety.vm$;
  }

  async ngAfterViewInit(): Promise<void> {
    this.safety.attachVideoElement(this.videoElRef.nativeElement);
    await this.safety.autoStartIfPermitted();
  }

  ngOnDestroy(): void {
   
    this.safety.stop();
  }

 
  imOkayBeforeAlert(): void {
    this.safety.userImOkay();
  }


  sendAlertNow(): void {
    this.safety.triggerAlertNow();
  }

 
  imOkayAfterAlert(): void {
    this.safety.notifyContactsImFine();
  }

 
  closePopup(): void {
    this.safety.userImOkay();
  }
}
