import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { ContactsService, DoctorContact, DoctorAppointment, DoctorNote } from '../contacts.service';

type ModalKind = 'report' | 'notes' | 'voice' | 'schedule';

declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

@Component({
  selector: 'app-persona1doctors',
  templateUrl: './persona1doctors.component.html',
  styleUrls: ['./persona1doctors.component.scss'],
})
export class Persona1doctorsComponent implements OnInit, OnDestroy {
  doctorId = '';
  doctor: DoctorContact | null = null;

  currentTime = '';
  currentDayLabel = '';
  private clockTimerId: number | null = null;

  
  modalOpen = false;
  modalKind: ModalKind = 'report';
  statusMessage = '';

 
  doctorNotes: DoctorNote[] = [];
  doctorAppointments: DoctorAppointment[] = [];

 
  availableSlots: string[] = [];

  
  isListening = false;
  listenSeconds = 0;
  private listenTimerId: number | null = null;

  transcriptText = '';
  speechError = '';

  private recognition: any = null;
  private finalParts: string[] = [];
  private lastFinalChunk = '';

  private sub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private contactsService: ContactsService
  ) {}

  ngOnInit(): void {
    this.updateNow();
    this.clockTimerId = window.setInterval(() => this.updateNow(), 30_000);

    
    this.sub.add(
      this.route.paramMap.subscribe((pm) => {
        const id = pm.get('id');

        if (!id) {
          const first = this.contactsService.doctorsList[0];
          if (first) this.router.navigate(['/persona1/doctors', first.id], { replaceUrl: true });
          else this.router.navigate(['/persona1/contacts'], { replaceUrl: true });
          return;
        }

        this.doctorId = id;
        this.refreshDoctorOrRedirect();
        this.refreshDoctorData();
        this.buildSlotsForDoctor();
      })
    );

    
    this.sub.add(
      this.contactsService.state$.subscribe(() => {
        this.refreshDoctorOrRedirect();
        this.refreshDoctorData();
        this.buildSlotsForDoctor();
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
    this.stopListening();

    if (this.clockTimerId !== null) {
      window.clearInterval(this.clockTimerId);
      this.clockTimerId = null;
    }
  }

  private updateNow(): void {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    this.currentDayLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  private refreshDoctorOrRedirect(): void {
    const d = this.contactsService.doctorsList.find(x => x.id === this.doctorId);
    this.doctor = d ?? null;

    if (!this.doctor) {
      const first = this.contactsService.doctorsList[0];
      if (first) this.router.navigate(['/persona1/doctors', first.id], { replaceUrl: true });
      else this.router.navigate(['/persona1/contacts'], { replaceUrl: true });
    }
  }

  private refreshDoctorData(): void {
    if (!this.doctorId) return;
    this.doctorNotes = this.contactsService.getDoctorNotes(this.doctorId);
    this.doctorAppointments = this.contactsService.getDoctorAppointments(this.doctorId);
  }


  openSendReport(): void {
    this.modalKind = 'report';
    this.statusMessage = '';
    this.modalOpen = true;
  }

  openSendNotes(): void {
    this.modalKind = 'notes';
    this.statusMessage = '';
    this.modalOpen = true;
  }

  openVoiceNote(): void {
    this.modalKind = 'voice';
    this.statusMessage = '';
    this.transcriptText = '';
    this.speechError = '';
    this.finalParts = [];
    this.lastFinalChunk = '';
    this.modalOpen = true;
  }

  openSchedule(): void {
    this.modalKind = 'schedule';
    this.statusMessage = '';
    this.modalOpen = true;
  }

  closeModal(): void {
    this.modalOpen = false;
    this.statusMessage = '';
    this.speechError = '';
    this.stopListening();
  }

 
  confirmSendReportToDoctor(): void {
    if (!this.doctor) return;
    console.log('Sending medication report to doctor:', this.doctor);
    this.statusMessage = `Report sent to ${this.doctor.name}.`;
    this.modalOpen = false;
  }

 
  confirmSendNotesToDoctor(): void {
    if (!this.doctor) return;
    if (this.doctorNotes.length === 0) return;

    console.log('Sending notes to doctor:', this.doctor, this.doctorNotes);

    this.contactsService.clearDoctorNotes(this.doctorId);
    this.refreshDoctorData();

    this.statusMessage = `Notes sent to ${this.doctor.name}.`;
    this.modalOpen = false;
  }


  startListening(): void {
    this.speechError = '';
    this.transcriptText = '';
    this.finalParts = [];
    this.lastFinalChunk = '';

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      this.speechError = 'Speech-to-text is not supported in this browser (try Chrome).';
      return;
    }

    const rec = new SR();
    this.recognition = rec;

    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event: any) => {
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const chunk = String(res[0]?.transcript || '').trim();
        if (!chunk) continue;

        if (res.isFinal) {
          if (chunk !== this.lastFinalChunk) {
            this.finalParts.push(chunk);
            this.lastFinalChunk = chunk;
          }
        } else {
          interim += (interim ? ' ' : '') + chunk;
        }
      }

      const finalText = this.finalParts.join(' ').trim();
      const combined = `${finalText}${finalText && interim ? ' ' : ''}${interim}`.trim();
      this.transcriptText = combined;
    };

    rec.onerror = (e: any) => {
      this.speechError = e?.error ? `Speech error: ${e.error}` : 'Speech error occurred.';
      this.stopListening();
    };

    rec.onend = () => {
      this.isListening = false;
      this.clearListenTimer();
    };

    try {
      rec.start();
      this.isListening = true;
      this.listenSeconds = 0;
      this.startListenTimer();
    } catch {
      this.speechError = 'Could not start speech recognition.';
      this.isListening = false;
      this.clearListenTimer();
    }
  }

  stopListening(): void {
    if (this.recognition) {
      try { this.recognition.stop(); } catch {}
      this.recognition = null;
    }
    this.isListening = false;
    this.clearListenTimer();
  }

  saveTranscriptAsNote(): void {
    const text = (this.transcriptText || '').trim();
    if (!text) return;
    if (!this.doctorId) return;

    this.contactsService.addDoctorNote(this.doctorId, text);
    this.refreshDoctorData();

    this.transcriptText = '';
    this.finalParts = [];
    this.lastFinalChunk = '';
  }

  private startListenTimer(): void {
    this.clearListenTimer();
    this.listenTimerId = window.setInterval(() => (this.listenSeconds += 1), 1000);
  }

  private clearListenTimer(): void {
    if (this.listenTimerId !== null) {
      window.clearInterval(this.listenTimerId);
      this.listenTimerId = null;
    }
  }

  formatTimer(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

 
  private buildSlotsForDoctor(): void {
    if (!this.doctorId) { this.availableSlots = []; return; }

    const base = this.generateUpcomingSlotsIso();
    const taken = new Set(this.contactsService.getDoctorAppointments(this.doctorId).map(a => a.iso));
    const free = base.filter(iso => !taken.has(iso));

    free.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    this.availableSlots = free;
  }

  private generateUpcomingSlotsIso(): string[] {
    const slots: string[] = [];
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    const hours = [9, 11, 15];
    for (let dayOffset = 0; dayOffset < 4; dayOffset++) {
      for (const h of hours) {
        const d = new Date(start);
        d.setDate(start.getDate() + dayOffset);
        d.setHours(h, 0, 0, 0);
        slots.push(d.toISOString());
      }
    }
    return slots;
  }

  scheduleSlot(iso: string): void {
    if (!this.doctorId) return;

    this.contactsService.addDoctorAppointment(this.doctorId, iso);
    this.refreshDoctorData();
    this.buildSlotsForDoctor();

    this.statusMessage = 'Appointment request sent. Waiting for doctor confirmation.';
    this.modalOpen = false;
  }

  cancelAppointment(ap: DoctorAppointment): void {
    this.contactsService.cancelDoctorAppointment(this.doctorId, ap.id);
    this.refreshDoctorData();
    this.buildSlotsForDoctor();
  }


  formatAppointment(iso: string): string {
    const d = new Date(iso);
    const day = d.toLocaleDateString('en-GB', { weekday: 'short' });
    const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return `${day} ${date}, ${time}`;
  }

  formatNoteTime(createdAtIso: string): string {
    const d = new Date(createdAtIso);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  goBack(): void {
    this.router.navigate(['/persona1/contacts']);
  }
}
