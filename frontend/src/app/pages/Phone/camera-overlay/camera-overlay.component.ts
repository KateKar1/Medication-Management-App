import {
  Component,
  AfterViewInit,
  EventEmitter,
  Output,
  ViewChild,
  ElementRef,
  OnDestroy
} from '@angular/core';

import {
  BrowserMultiFormatReader,
  BarcodeFormat,
  DecodeHintType
} from '@zxing/library';

@Component({
  selector: 'app-camera-overlay',
  templateUrl: './camera-overlay.component.html',
  styleUrls: ['./camera-overlay.component.scss']
})
export class CameraOverlayComponent implements AfterViewInit, OnDestroy {

  @ViewChild('video', { static: true })
  video!: ElementRef<HTMLVideoElement>;

  @Output() scanned = new EventEmitter<string>();

  private reader!: BrowserMultiFormatReader;
  private controls: any;

  ngAfterViewInit(): void {
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.CODE_128
    ]);

    this.reader = new BrowserMultiFormatReader(hints);

    setTimeout(async () => {
      this.controls = await this.reader.decodeFromVideoDevice(
        null,
        this.video.nativeElement,
        (result, error) => {
          if (result) {
            console.log('SCAN OK:', result.getText());
            this.scanned.emit(result.getText());
            this.close();
          }
        }
      );
    }, 300);
  }

  close(): void {
    if (this.controls) {
      this.controls.stop();
      this.controls = null;
    }
  }

  ngOnDestroy(): void {
    this.close();
  }
}
