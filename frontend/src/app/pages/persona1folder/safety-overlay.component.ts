import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { Observable } from 'rxjs';
import { SafetyMonitorService, SafetyVM } from './safety-monitor.service';

@Component({
  selector: 'app-safety-overlay',
  templateUrl: './safety-overlay.component.html',
  styleUrls: ['./safety-overlay.component.scss'],
})
export class SafetyOverlayComponent implements AfterViewInit, OnDestroy {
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
   
  }

  // BEFORE ALERT
  imOkay(): void {
    this.safety.userImOkay();
  }

  sendAlertNow(): void {
    this.safety.triggerAlertNow();
  }

  // AFTER ALERT
  tellContactsImOk(): void {
    this.safety.notifyContactsImFine();
  }

  closePopup(): void {
    this.safety.userImOkay();
  }
}
