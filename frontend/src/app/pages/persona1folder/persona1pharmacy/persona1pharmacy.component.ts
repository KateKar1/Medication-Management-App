import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, interval } from 'rxjs';

import {
  ContactsService,
  Pharmacy,
  PharmacyRefillItem,
  PharmacyRefillRequest,
  RefillDeliveryMode,
  RefillUrgency
} from '../contacts.service';
import { MedicationService, Medication } from '../medication.service';

type RefillMedVM = {
  key: string;
  name: string;
  strength: string;
  dailyDose: number;
  suggested: number;
  selected: boolean;
  qty: number;
};

@Component({
  selector: 'app-persona1pharmacy',
  templateUrl: './persona1pharmacy.component.html',
  styleUrls: ['./persona1pharmacy.component.scss'],
})
export class Persona1pharmacyComponent implements OnInit, OnDestroy {
  currentTime = '';
  currentDayLabel = '';
  private clockSub?: Subscription;

  pharmacyId = '';
  pharmacy: Pharmacy | null = null;

  refillHistory: PharmacyRefillRequest[] = [];

  refillOpen = false;

  refillMeds: RefillMedVM[] = [];
  mode: RefillDeliveryMode = 'pickup';
  urgency: RefillUrgency = 'normal';

  isRecording = false;
  liveTranscript = '';
  finalTranscript = '';
  private recognition: any = null;

  lastActionMessage = '';

  private sub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public contacts: ContactsService,
    private meds: MedicationService
  ) {}

  ngOnInit(): void {
    this.updateNow();
    this.clockSub = interval(30_000).subscribe(() => this.updateNow());

    this.sub.add(
      this.route.paramMap.subscribe((pm) => {
        const id = pm.get('id');

        if (!id) {
          const first = this.contacts.yourPharmacies[0];
          if (first) this.router.navigate(['/persona1/pharmacy', first.id], { replaceUrl: true });
          else this.router.navigate(['/persona1/contacts'], { replaceUrl: true });
          return;
        }

        this.pharmacyId = id;
        this.loadPharmacyOrRedirect();
        this.refreshRefillHistory();
      })
    );

    // keep refillHistory in sync when state changes (send/cancel/remove)
    this.sub.add(
      this.contacts.state$.subscribe(() => {
        // if this pharmacy was removed, redirect away
        this.loadPharmacyOrRedirect();
        this.refreshRefillHistory();
      })
    );

    // rebuild refill meds if meds change while modal open
    this.sub.add(
      this.meds.medications$.subscribe(() => {
        if (this.refillOpen) this.buildRefillMeds();
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
    this.clockSub?.unsubscribe();
    this.stopRecording();
  }

  private updateNow(): void {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    this.currentDayLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  private loadPharmacyOrRedirect(): void {
    const p = this.contacts.yourPharmacies.find(x => x.id === this.pharmacyId);
    this.pharmacy = p ?? null;

    if (!this.pharmacy) {
      const first = this.contacts.yourPharmacies[0];
      if (first) this.router.navigate(['/persona1/pharmacy', first.id], { replaceUrl: true });
      else this.router.navigate(['/persona1/contacts'], { replaceUrl: true });
    }
  }

  private refreshRefillHistory(): void {
    if (!this.pharmacyId) { this.refillHistory = []; return; }
    this.refillHistory = this.contacts.getPharmacyRefills(this.pharmacyId);
  }



  openRefill(): void {
    this.lastActionMessage = '';
    this.mode = 'pickup';
    this.urgency = 'normal';
    this.resetTranscript();
    this.buildRefillMeds();
    this.refillOpen = true;
  }

  closeRefill(): void {
    this.refillOpen = false;
    this.stopRecording();
  }

  private buildRefillMeds(): void {
    const list = this.medsSnapshot();

    const map = new Map<string, { name: string; strength: string; dailyDose: number }>();

    for (const m of list) {
      const key = `${m.name}|${m.strength}`;
      const cur = map.get(key);
      if (!cur) map.set(key, { name: m.name, strength: m.strength, dailyDose: m.pills });
      else map.set(key, { ...cur, dailyDose: cur.dailyDose + m.pills });
    }

    const existing = new Map(this.refillMeds.map(x => [x.key, x]));

    this.refillMeds = Array.from(map.entries()).map(([key, v]) => {
      const suggested = v.dailyDose * 30;
      const prev = existing.get(key);

      return {
        key,
        name: v.name,
        strength: v.strength,
        dailyDose: v.dailyDose,
        suggested,
        selected: prev?.selected ?? true,
        qty: prev?.qty ?? suggested,
      };
    });
  }

  private medsSnapshot(): Medication[] {
    const anySvc: any = this.meds as any;
    const subj = anySvc['medicationsSubject'];
    const value = subj?.value;
    return Array.isArray(value) ? value : [];
  }

  toggleMed(m: RefillMedVM): void { m.selected = !m.selected; }
  decQty(m: RefillMedVM): void { m.qty = Math.max(0, m.qty - 10); }
  incQty(m: RefillMedVM): void { m.qty = m.qty + 10; }

  setMode(v: RefillDeliveryMode): void { this.mode = v; }
  setUrgency(v: RefillUrgency): void { this.urgency = v; }

  canSend(): boolean {
    return this.refillMeds.some(x => x.selected && x.qty > 0);
  }

  sendRefill(): void {
    if (!this.canSend()) return;

    const items: PharmacyRefillItem[] = this.refillMeds
      .filter(x => x.selected && x.qty > 0)
      .map(x => ({
        key: x.key,
        name: x.name,
        strength: x.strength,
        qty: x.qty,
        dailyDose: x.dailyDose,
      }));

    this.contacts.addPharmacyRefill(this.pharmacyId, {
      mode: this.mode,
      urgency: this.urgency,
      items,
      message: this.finalTranscript.trim() ? this.finalTranscript.trim() : undefined,
      status: 'pending',
    });

    this.refreshRefillHistory();
    this.lastActionMessage = 'Refill request sent.';
    this.refillOpen = false;
    this.stopRecording();
  }


  cancelRefill(req: PharmacyRefillRequest): void {
    if (req.status !== 'pending') return;
    this.contacts.cancelPharmacyRefill(this.pharmacyId, req.id);
    this.refreshRefillHistory();
  }

  
  removeThisPharmacy(): void {
    if (!this.pharmacyId) return;
    this.contacts.removeYourPharmacy(this.pharmacyId);
    
    this.router.navigate(['/persona1/contacts'], { replaceUrl: true });
  }



  private getSpeechCtor(): any {
    return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  }

  startRecording(): void {
    const SR = this.getSpeechCtor();
    if (!SR) {
      this.lastActionMessage = 'Speech recognition is not supported in this browser.';
      return;
    }

    this.resetTranscript();

    const rec = new SR();
    this.recognition = rec;

    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = (res[0]?.transcript || '').trim();
        if (!text) continue;

        if (res.isFinal) this.finalTranscript = (this.finalTranscript + ' ' + text).trim();
        else interim = (interim + ' ' + text).trim();
      }

      this.liveTranscript = (this.finalTranscript + (interim ? ' ' + interim : '')).trim();
    };

    rec.onend = () => {
      if (this.isRecording) this.isRecording = false;
    };

    try {
      rec.start();
      this.isRecording = true;
    } catch {
      this.isRecording = false;
    }
  }

  stopRecording(): void {
    if (this.recognition) {
      try { this.recognition.stop(); } catch {}
      this.recognition = null;
    }
    this.isRecording = false;
    this.liveTranscript = this.finalTranscript.trim();
  }

  private resetTranscript(): void {
    this.liveTranscript = '';
    this.finalTranscript = '';
  }



  goBack(): void {
    this.router.navigate(['/persona1/contacts']);
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }

  formatTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  requestSummary(reqItems: { name: string; strength: string; qty: number }[]): string {
    return reqItems.map(x => `${x.name} ${x.strength} (${x.qty})`).join(', ');
  }
}
