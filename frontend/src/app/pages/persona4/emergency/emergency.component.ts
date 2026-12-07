import { Component, OnDestroy } from '@angular/core';

type EmergencyState = 'default' | 'holding' | 'notified';

@Component({
  selector: 'app-emergency',
  templateUrl: './emergency.component.html',
  styleUrls: ['./emergency.component.scss'],
})
export class EmergencyComponent implements OnDestroy {
  state: EmergencyState = 'default';
  countdown = 3;

  private holdTimer: any = null;
  private notifiedTimeout: any = null;

  onPressStart(): void {
    if (this.state === 'notified') return;

    // Prevent multiple timers if user triggers pressstart twice
    this.clearTimers();

    this.state = 'holding';
    this.countdown = 3;

    this.holdTimer = setInterval(() => {
      this.countdown--;

      // When countdown reaches 0, finish hold
      if (this.countdown <= 0) {
        this.clearHoldTimer();

        // Optional small delay before showing notified
        this.notifiedTimeout = setTimeout(() => {
          this.state = 'notified';
        }, 500);
      }
    }, 1000);
  }

  onPressEnd(): void {
    if (this.state !== 'holding') return;

    this.clearTimers();
    this.state = 'default';
    this.countdown = 3;
  }

  /**
   * Use a getter so the template stays compatible with Angular parsers
   * that do not allow computed keys like {[countdownClass]: ...}.
   */
  get containerClasses(): { [klass: string]: boolean } {
    const countClass = `count-${this.countdown}`;

    return {
      holding: this.state === 'holding',
      notified: this.state === 'notified',
      [countClass]: this.state === 'holding',
    };
  }

  private clearHoldTimer(): void {
    if (this.holdTimer) {
      clearInterval(this.holdTimer);
      this.holdTimer = null;
    }
  }

  private clearTimers(): void {
    this.clearHoldTimer();

    if (this.notifiedTimeout) {
      clearTimeout(this.notifiedTimeout);
      this.notifiedTimeout = null;
    }
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }
}
