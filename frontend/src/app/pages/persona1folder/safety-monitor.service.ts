import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  FilesetResolver,
  PoseLandmarker,
  PoseLandmarkerResult,
} from '@mediapipe/tasks-vision';

export type SafetyLevel = 'ok' | 'warn' | 'danger';

export interface SafetyVM {
  level: SafetyLevel;
  label: string;
  countdownActive: boolean;
  countdownLeft: number; // seconds remaining
  errorText: string | null;

  // explicit state for the overlay UI
  alertSent: boolean;        // true once alert is sent (auto countdown or "Send alert now")
  contactsOkSent: boolean;   // true once user notifies contacts they are OK
}

type CountdownReason = 'fall' | 'fall_out_of_view';

@Injectable()
export class SafetyMonitorService {
  private static readonly LOCAL_MODEL_URL = 'assets/models/pose_landmarker_lite.task';
  private static readonly REMOTE_MODEL_URL =
    'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

 
  private static readonly FRAME_INTERVAL_MS = 80; // ~12.5 fps

  // Countdown
  private static readonly COUNTDOWN_MS = 30_000;
  private static readonly BEEP_MARKS_SEC = [5, 10, 15, 20, 25];

  // ===== Fall detection (MORE SENSITIVE) =====
  private static readonly FALL_DY_PX = 45;
  private static readonly FALL_HEIGHT_DROP_PX = 65;
  private static readonly FALL_TORSO_ANGLE_DROP_DEG = 14;
  private static readonly FALL_MIN_SIGNALS = 2;

  // Extra “collapse” signals
  private static readonly FALL_TORSO_NEAR_HORIZONTAL_DEG = 34;
  private static readonly FALL_RATIO_JUMP = 0.45;

  private static readonly FALL_OUT_OF_VIEW_WINDOW_MS = 2600;
  private static readonly FALL_COOLDOWN_MS = 2200;

  // Geometry set for bbox and posture
  private static readonly GEOM_KEYPOINTS = [0, 11, 12, 23, 24, 25, 26, 27, 28, 13, 14];

  // UI video (optional)
  private uiVideoEl: HTMLVideoElement | null = null;

  // Processing video (always exists while running)
  private processingVideoEl: HTMLVideoElement | null = null;

  private stream: MediaStream | null = null;
  private landmarker: PoseLandmarker | null = null;
  private rafId: number | null = null;
  private lastProcessAt = 0;

  private hadPoseEver = false;

  // Geometry history (for fall signals)
  private lastCenterYpx: number | null = null;
  private lastHeightPx: number | null = null;
  private lastTorsoAngleDeg: number | null = null;
  private lastRatio: number | null = null;

  private fallSuspectUntil = 0;
  private lastFallAt = 0;

  // Sticky check-in state
  private checkinActive = false;
  private checkinReason: CountdownReason | null = null;
  private countdownStartedAt = 0;
  private countdownUntil = 0;
  private alertFired = false;

  // post-alert “I’m OK” notification state
  private okNotified = false;

  // Sound state
  private beepIndex = 0;
  private audioCtx: AudioContext | null = null;

  // Voice state (LOCKED)
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private voiceLocked = false; 
  private spokenAlertSent = false;
  private spokenOkSent = false;

  private readonly _running$ = new BehaviorSubject<boolean>(false);
  readonly running$: Observable<boolean> = this._running$.asObservable();

  private readonly _vm$ = new BehaviorSubject<SafetyVM>({
    level: 'warn',
    label: 'Safety off',
    countdownActive: false,
    countdownLeft: 0,
    errorText: null,
    alertSent: false,
    contactsOkSent: false,
  });
  readonly vm$: Observable<SafetyVM> = this._vm$.asObservable();

  constructor(private zone: NgZone) {}

  /** Optional: binds the UI <video> from your overlay. */
  attachVideoElement(video: HTMLVideoElement): void {
    this.uiVideoEl = video;
    this.uiVideoEl.playsInline = true;
    this.uiVideoEl.muted = true;

    if (this.stream) {
      this.uiVideoEl.srcObject = this.stream;
      void this.uiVideoEl.play().catch(() => undefined);
    }
  }

  async autoStartIfPermitted(): Promise<void> {
    try {
      const nav: any = navigator as any;
      const status = await nav.permissions?.query?.({ name: 'camera' });
      if (status && status.state === 'granted') await this.start();
    } catch {
      // ignore
    }
  }

  async start(): Promise<void> {
    if (this._running$.value) return;

    this.setVM({
      level: 'warn',
      label: 'Starting…',
      countdownActive: false,
      countdownLeft: 0,
      errorText: null,
      alertSent: false,
      contactsOkSent: false,
    });

    await this.ensureLandmarker();
    this.ensureAudioContext();
    this.ensureProcessingVideo();
    this.primeVoices();

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user' },
      audio: false,
    });

    this.processingVideoEl!.srcObject = this.stream;
    await this.processingVideoEl!.play();

    if (this.uiVideoEl) {
      this.uiVideoEl.srcObject = this.stream;
      await this.uiVideoEl.play().catch(() => undefined);
    }

    this.resetRuntimeState();

    this._running$.next(true);

    this.setVM({
      level: 'ok',
      label: 'Monitoring',
      countdownActive: false,
      countdownLeft: 0,
      errorText: null,
      alertSent: false,
      contactsOkSent: false,
    });

    this.zone.runOutsideAngular(() => {
      this.lastProcessAt = 0;
      this.tick();
    });
  }

  /** Allows the user to deactivate monitoring. */
  stop(): void {
    if (this.rafId != null) cancelAnimationFrame(this.rafId);
    this.rafId = null;

    if (this.stream) for (const t of this.stream.getTracks()) t.stop();
    this.stream = null;

    this._running$.next(false);

    this.resetRuntimeState();

    this.setVM({
      level: 'warn',
      label: 'Safety off',
      countdownActive: false,
      countdownLeft: 0,
      errorText: null,
      alertSent: false,
      contactsOkSent: false,
    });
  }

  /** Dismiss overlay and return to monitoring state. */
  userImOkay(): void {
    this.checkinActive = false;
    this.checkinReason = null;
    this.countdownStartedAt = 0;
    this.countdownUntil = 0;

    this.alertFired = false;
    this.okNotified = false;

    this.beepIndex = 0;
    this.spokenAlertSent = false;
    this.spokenOkSent = false;

    this.setVM({
      level: 'ok',
      label: 'Monitoring',
      countdownActive: false,
      countdownLeft: 0,
      errorText: null,
      alertSent: false,
      contactsOkSent: false,
    });
  }

  /** Immediate alert (user pressed “Send alert now”). */
  triggerAlertNow(): void {
    this.alertFired = true;
    this.checkinActive = true;
    this.okNotified = false;

    this.setVM({
      level: 'danger',
      label: 'Alert sent',
      countdownActive: true,
      countdownLeft: 0,
      errorText: 'An alert has been sent to your emergency contacts.',
      alertSent: true,
      contactsOkSent: false,
    });

    this.speakAlertSentOnce();
  }

  /** Post-alert: user notifies contacts they are OK. */
  notifyContactsImFine(): void {
    if (!this.alertFired) {
      this.userImOkay();
      return;
    }

    this.okNotified = true;

    this.setVM({
      level: 'ok',
      label: 'Contacts notified',
      countdownActive: true,
      countdownLeft: 0,
      errorText: "We've notified your emergency contacts that you are OK.",
      alertSent: true,
      contactsOkSent: true,
    });

    this.speakOkSentOnce();
  }

  public speakContactsOkWithSameVoice(): void {
    // Ensure voices have been primed (will not override once locked)
    this.primeVoices();
    this.speakTextFemale("We have notified your emergency contacts that you are OK.");
  }

  /* ======================== internals ======================== */

  private resetRuntimeState(): void {
    this.hadPoseEver = false;

    this.lastCenterYpx = null;
    this.lastHeightPx = null;
    this.lastTorsoAngleDeg = null;
    this.lastRatio = null;

    this.fallSuspectUntil = 0;
    this.lastFallAt = 0;

    this.checkinActive = false;
    this.checkinReason = null;
    this.countdownStartedAt = 0;
    this.countdownUntil = 0;

    this.alertFired = false;
    this.okNotified = false;

    this.beepIndex = 0;
    this.spokenAlertSent = false;
    this.spokenOkSent = false;
  }

  private ensureProcessingVideo(): void {
    if (this.processingVideoEl) return;

    const v = document.createElement('video');
    v.playsInline = true;
    v.muted = true;
    v.setAttribute('playsinline', 'true');

    v.style.position = 'fixed';
    v.style.left = '-10000px';
    v.style.top = '0';
    v.style.width = '1px';
    v.style.height = '1px';
    v.style.opacity = '0';

    document.body.appendChild(v);
    this.processingVideoEl = v;
  }

  private async ensureLandmarker(): Promise<void> {
    if (this.landmarker) return;

    const fileset = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    const modelUrl = await this.pickWorkingModelUrl(
      SafetyMonitorService.LOCAL_MODEL_URL,
      SafetyMonitorService.REMOTE_MODEL_URL
    );

    this.landmarker = await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: modelUrl,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  }

  private async pickWorkingModelUrl(localUrl: string, remoteUrl: string): Promise<string> {
    try {
      const res = await fetch(localUrl, { method: 'HEAD' });
      if (res.ok) return localUrl;
    } catch {
      // ignore
    }
    return remoteUrl;
  }

  private ensureAudioContext(): void {
    if (this.audioCtx) return;
    const W: any = window as any;
    const Ctx = window.AudioContext || W.webkitAudioContext;
    if (!Ctx) return;
    this.audioCtx = new Ctx();
  }

  private async playCalmBeep(): Promise<void> {
    if (!this.audioCtx) return;

    try {
      if (this.audioCtx.state === 'suspended') await this.audioCtx.resume();
    } catch {
      // ignore
    }

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.frequency.value = 523;
    osc2.frequency.value = 659;
    osc1.type = 'sine';
    osc2.type = 'sine';

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.04);

    osc1.stop(now + 0.38);
    osc2.stop(now + 0.38);
  }

  
  private primeVoices(): void {
    const synth = window.speechSynthesis;
    if (!synth) return;

    if (!this.voiceLocked && !this.preferredVoice) {
      const picked = this.pickPreferredFemaleVoice(synth.getVoices());
      if (picked) {
        this.preferredVoice = picked;
        this.voiceLocked = true; // lock on first successful pick
      }
    }

    
    if (!this.preferredVoice && !this.voiceLocked) {
      const handler = () => {
        if (!this.voiceLocked && !this.preferredVoice) {
          const picked = this.pickPreferredFemaleVoice(synth.getVoices());
          if (picked) {
            this.preferredVoice = picked;
            this.voiceLocked = true;
          }
        }
        synth.removeEventListener('voiceschanged', handler);
      };
      synth.addEventListener('voiceschanged', handler);
    }
  }

  private pickPreferredFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
    if (!voices || voices.length === 0) return null;

    const preferredNameHints = [
      'female',
      'woman',
      'google uk english female',
      'google us english',
      'microsoft zira',
      'zira',
      'susan',
      'samantha',
      'victoria',
      'karen',
      'tessa',
    ];

    const enVoices = voices.filter(v => (v.lang || '').toLowerCase().startsWith('en'));

    const byHint = (list: SpeechSynthesisVoice[]) => {
      const lc = (s: string) => (s || '').toLowerCase();
      for (const hint of preferredNameHints) {
        const found = list.find(v => lc(v.name).includes(hint) || lc(v.voiceURI).includes(hint));
        if (found) return found;
      }
      return null;
    };

    return byHint(enVoices) || byHint(voices) || enVoices[0] || voices[0];
  }

  private speakAlertSentOnce(): void {
    if (this.spokenAlertSent) return;
    this.spokenAlertSent = true;
    this.speakTextFemale('An alert has been sent to your emergency contacts.');
  }

  private speakOkSentOnce(): void {
    if (this.spokenOkSent) return;
    this.spokenOkSent = true;
    this.speakTextFemale("We have notified your emergency contacts that you are OK.");
  }

 
  private speakTextFemale(text: string): void {
    const synth = window.speechSynthesis;
    if (!synth) return;

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.95;
      utter.pitch = 1.05;
      utter.volume = 1.0;

     
      if (!this.preferredVoice && !this.voiceLocked) {
        const picked = this.pickPreferredFemaleVoice(synth.getVoices());
        if (picked) {
          this.preferredVoice = picked;
          this.voiceLocked = true;
        }
      }

      if (this.preferredVoice) {
        utter.voice = this.preferredVoice;
        if (this.preferredVoice.lang) utter.lang = this.preferredVoice.lang;
      }

      synth.cancel();
      synth.speak(utter);
    } catch {
      // ignore
    }
  }

  private tick(): void {
    this.rafId = requestAnimationFrame(() => this.tick());

    if (!this._running$.value) return;
    if (!this.landmarker || !this.processingVideoEl) return;
    if (this.processingVideoEl.readyState < 2) return;

    const now = performance.now();
    if (now - this.lastProcessAt < SafetyMonitorService.FRAME_INTERVAL_MS) return;
    this.lastProcessAt = now;

    let result: PoseLandmarkerResult;
    try {
      result = this.landmarker.detectForVideo(this.processingVideoEl, now);
    } catch {
      if (this.checkinActive) this.advanceStickyCountdown(now);
      else {
        this.setVM({
          level: 'warn',
          label: 'Monitor error',
          countdownActive: false,
          countdownLeft: 0,
          errorText: 'Pose model failed to run.',
          alertSent: false,
          contactsOkSent: false,
        });
      }
      return;
    }

    const pose = result.landmarks?.[0];
    const w = this.processingVideoEl.videoWidth || 1;
    const h = this.processingVideoEl.videoHeight || 1;

    // ===================== NO POSE =====================
    if (!pose || pose.length === 0) {
      if (!this.hadPoseEver) {
        if (!this.checkinActive) {
          this.setVM({
            level: 'warn',
            label: 'No person detected',
            countdownActive: false,
            countdownLeft: 0,
            errorText: null,
            alertSent: false,
            contactsOkSent: false,
          });
        } else {
          this.advanceStickyCountdown(now);
        }
        return;
      }

      if (!this.checkinActive && now <= this.fallSuspectUntil && !this.alertFired) {
        this.startStickyCountdown(now, 'fall_out_of_view', 'Possible fall (out of view)');
      }

      if (this.checkinActive) this.advanceStickyCountdown(now);
      return;
    }

    // ===================== HAVE POSE =====================
    this.hadPoseEver = true;

    const geom = this.poseGeometry(pose, w, h);
    const fallSignals = this.computeFallSignals(now, geom);

    if (fallSignals >= SafetyMonitorService.FALL_MIN_SIGNALS && !this.alertFired) {
      this.fallSuspectUntil = now + SafetyMonitorService.FALL_OUT_OF_VIEW_WINDOW_MS;

      if (!this.checkinActive) {
        this.startStickyCountdown(now, 'fall', 'Possible fall detected');
      }
    }

    if (!this.checkinActive) {
      this.setVM({
        level: 'ok',
        label: 'Monitoring',
        countdownActive: false,
        countdownLeft: 0,
        errorText: null,
        alertSent: false,
        contactsOkSent: false,
      });
      return;
    }

    this.advanceStickyCountdown(now);
  }

  private startStickyCountdown(now: number, reason: CountdownReason, label: string): void {
    if (this.alertFired) return;

    this.checkinActive = true;
    this.checkinReason = reason;

    this.countdownStartedAt = now;
    this.countdownUntil = now + SafetyMonitorService.COUNTDOWN_MS;

    this.beepIndex = 0;
    this.okNotified = false;
    this.spokenOkSent = false;

    this.setVM({
      level: 'warn',
      label,
      countdownActive: true,
      countdownLeft: Math.ceil(SafetyMonitorService.COUNTDOWN_MS / 1000),
      errorText: null,
      alertSent: false,
      contactsOkSent: false,
    });
  }

  private advanceStickyCountdown(now: number): void {
    if (!this.checkinActive) return;

    // POST-ALERT STATE
    if (this.alertFired) {
      if (this.okNotified) {
        this.setVM({
          level: 'ok',
          label: 'Contacts notified',
          countdownActive: true,
          countdownLeft: 0,
          errorText: "We've notified your emergency contacts that you are OK.",
          alertSent: true,
          contactsOkSent: true,
        });
      } else {
        this.setVM({
          level: 'danger',
          label: 'Alert sent',
          countdownActive: true,
          countdownLeft: 0,
          errorText: 'An alert has been sent to your emergency contacts.',
          alertSent: true,
          contactsOkSent: false,
        });
        this.speakAlertSentOnce();
      }
      return;
    }

    const elapsedMs = Math.max(0, now - this.countdownStartedAt);
    const elapsedSec = elapsedMs / 1000;

    while (
      this.beepIndex < SafetyMonitorService.BEEP_MARKS_SEC.length &&
      elapsedSec >= SafetyMonitorService.BEEP_MARKS_SEC[this.beepIndex]
    ) {
      this.beepIndex++;
      void this.playCalmBeep();
    }

    const leftMs = Math.max(0, this.countdownUntil - now);
    const leftSec = Math.ceil(leftMs / 1000);

    const label =
      this.checkinReason === 'fall'
        ? 'Possible fall detected'
        : 'Possible fall (out of view)';

    if (leftMs <= 0) {
      // Countdown finished => send alert
      this.alertFired = true;

      this.setVM({
        level: 'danger',
        label: 'Alert sent',
        countdownActive: true,
        countdownLeft: 0,
        errorText: 'An alert has been sent to your emergency contacts.',
        alertSent: true,
        contactsOkSent: false,
      });

      this.zone.run(() => this.triggerAlertNow());
      return;
    }

    this.setVM({
      level: 'warn',
      label,
      countdownActive: true,
      countdownLeft: leftSec,
      errorText: null,
      alertSent: false,
      contactsOkSent: false,
    });
  }

  // ===================== Geometry / posture helpers =====================

  private poseGeometry(
    pose: Array<{ x: number; y: number }>,
    w: number,
    h: number
  ): {
    centerYpx: number;
    heightPx: number;
    widthPx: number;
    torsoAngleDeg: number;
    ratio: number;
  } {
    const idx = [11, 12, 23, 24];
    let cy = 0;
    let ccount = 0;
    for (const i of idx) {
      const lm = pose[i];
      if (!lm) continue;
      cy += lm.y;
      ccount++;
    }
    const centerYnorm = ccount > 0 ? cy / ccount : (pose[0]?.y ?? 0.5);

    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (const i of SafetyMonitorService.GEOM_KEYPOINTS) {
      const lm = pose[i];
      if (!lm) continue;
      if (lm.x < minX) minX = lm.x;
      if (lm.x > maxX) maxX = lm.x;
      if (lm.y < minY) minY = lm.y;
      if (lm.y > maxY) maxY = lm.y;
    }

    const widthPx = Math.max(0, (maxX - minX) * w);
    const heightPx = Math.max(0, (maxY - minY) * h);
    const ratio = heightPx > 1 ? widthPx / heightPx : 0;

    const sL = pose[11], sR = pose[12], hL = pose[23], hR = pose[24];
    let torsoAngleDeg = 90;

    if (sL && sR && hL && hR) {
      const sx = (sL.x + sR.x) / 2;
      const sy = (sL.y + sR.y) / 2;
      const hx = (hL.x + hR.x) / 2;
      const hy = (hL.y + hR.y) / 2;

      const dx = (hx - sx) * w;
      const dy = (hy - sy) * h;

      const rad = Math.atan2(dy, dx);
      torsoAngleDeg = (Math.abs(rad) * 180) / Math.PI;
      if (torsoAngleDeg > 90) torsoAngleDeg = 180 - torsoAngleDeg;
    }

    return {
      centerYpx: centerYnorm * h,
      heightPx,
      widthPx,
      torsoAngleDeg,
      ratio,
    };
  }

  private computeFallSignals(
    now: number,
    geom: { centerYpx: number; heightPx: number; torsoAngleDeg: number; ratio: number }
  ): number {
    if (now - this.lastFallAt < SafetyMonitorService.FALL_COOLDOWN_MS) {
      this.lastCenterYpx = geom.centerYpx;
      this.lastHeightPx = geom.heightPx;
      this.lastTorsoAngleDeg = geom.torsoAngleDeg;
      this.lastRatio = geom.ratio;
      return 0;
    }

    let signals = 0;

    if (this.lastCenterYpx != null) {
      const dyPx = geom.centerYpx - this.lastCenterYpx;
      if (dyPx >= SafetyMonitorService.FALL_DY_PX) signals++;
    }

    if (this.lastHeightPx != null) {
      const heightDropPx = this.lastHeightPx - geom.heightPx;
      if (heightDropPx >= SafetyMonitorService.FALL_HEIGHT_DROP_PX) signals++;
    }

    if (this.lastTorsoAngleDeg != null) {
      const angleDrop = this.lastTorsoAngleDeg - geom.torsoAngleDeg;
      if (angleDrop >= SafetyMonitorService.FALL_TORSO_ANGLE_DROP_DEG) signals++;
    }

    if (geom.torsoAngleDeg <= SafetyMonitorService.FALL_TORSO_NEAR_HORIZONTAL_DEG) {
      signals++;
    }

    if (this.lastRatio != null) {
      const ratioJump = geom.ratio - this.lastRatio;
      if (ratioJump >= SafetyMonitorService.FALL_RATIO_JUMP) signals++;
    }

    this.lastCenterYpx = geom.centerYpx;
    this.lastHeightPx = geom.heightPx;
    this.lastTorsoAngleDeg = geom.torsoAngleDeg;
    this.lastRatio = geom.ratio;

    if (signals >= SafetyMonitorService.FALL_MIN_SIGNALS) {
      this.lastFallAt = now;
    }

    return signals;
  }

  private setVM(vm: SafetyVM): void {
    this.zone.run(() => this._vm$.next(vm));
  }
}
