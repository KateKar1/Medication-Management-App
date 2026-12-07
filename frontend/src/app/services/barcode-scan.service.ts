import { Injectable } from '@angular/core';
import { BrowserMultiFormatReader, Result } from '@zxing/browser';

@Injectable({
  providedIn: 'root'
})
export class BarcodeScanService {

  private codeReader = new BrowserMultiFormatReader();
  private active = false;

  async start(
    videoElement: HTMLVideoElement,
    onDetected: (code: string) => void
  ) {
    this.active = true;

    await this.codeReader.decodeFromVideoDevice(
      null,
      videoElement,
      (result: Result | undefined) => {
        if (result && this.active) {
          onDetected(result.getText());
          this.stop();
        }
      }
    );
  }

  stop() {
    this.active = false;
    this.codeReader.reset();
  }
}
