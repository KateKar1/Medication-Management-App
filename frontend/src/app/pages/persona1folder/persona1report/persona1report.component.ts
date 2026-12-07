import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { MedicationService, Medication, HistoryEntry } from '../medication.service';
import { ContactsService, Contact } from '../contacts.service';

interface HistoryDayGroup {
  dateIso: string;
  displayDate: string;
  entries: HistoryEntry[];
}

@Component({
  selector: 'app-persona1report',
  templateUrl: './persona1report.component.html',
  styleUrls: ['./persona1report.component.scss']
})
export class Persona1reportComponent implements OnInit, OnDestroy {
  currentTime = '';
  currentDayLabel = '';

  nextMedication: Medication | null = null;
  historyDays: HistoryDayGroup[] = [];


  showPostponePanel = false;


  showSendReportPanel = false;
  reportContacts: Contact[] = [];
  selectedContactId: number | null = null;
  lastSendMessage = '';

  private sub = new Subscription();

  constructor(
    private medService: MedicationService,
    private contactsService: ContactsService
  ) {}

  ngOnInit(): void {
    this.updateNow();
    this.sub.add(interval(30_000).subscribe(() => this.updateNow()));

    this.sub.add(
      this.medService.medications$.subscribe(() => {
        this.nextMedication = this.medService.getNextMedication();
        if (!this.nextMedication) {
          this.showPostponePanel = false;
        }
      })
    );

    this.sub.add(
      this.medService.history$.subscribe(() => {
        this.historyDays = this.medService.getHistoryGroupedByDate();
      })
    );

    
    this.sub.add(
      this.contactsService.getByTypes(['care', 'doctor']).subscribe((list) => {
        this.reportContacts = list;

        if (this.selectedContactId !== null && !list.some(c => c.id === this.selectedContactId)) {
          this.selectedContactId = null;
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  private updateNow(): void {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    this.currentDayLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  onConfirm(): void {
    if (!this.nextMedication) return;
    this.medService.confirmNextDose();
    this.showPostponePanel = false;
  }

  onPostponeClick(): void {
    if (!this.nextMedication) return;
    this.showPostponePanel = !this.showPostponePanel;
  }

  postpone(minutes: number): void {
    if (!this.nextMedication) return;
    this.medService.postponeNextDose(minutes);
    this.showPostponePanel = false;
  }

  miss(): void {
    if (!this.nextMedication) return;
    this.medService.missNextDose();
    this.showPostponePanel = false;
  }

  closePostponePanel(): void {
    this.showPostponePanel = false;
  }

  openSendReportPanel(): void {
    this.showSendReportPanel = true;
    this.lastSendMessage = '';
  }

  closeSendReportPanel(): void {
    this.showSendReportPanel = false;
  }

  selectReportContact(contact: Contact): void {
    this.selectedContactId = contact.id;
  }

  confirmSendReport(): void {
    if (this.selectedContactId === null) return;

    const contact = this.reportContacts.find(c => c.id === this.selectedContactId);
    if (!contact) return;

    console.log('Sending medication report to', contact);

    this.lastSendMessage = `Report sent to ${contact.name}`;
    this.showSendReportPanel = false;
  }
}
