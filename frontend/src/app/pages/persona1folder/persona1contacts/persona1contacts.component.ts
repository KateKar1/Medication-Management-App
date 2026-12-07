/* ============================
   persona1contacts.component.ts (FULL - corrected)
   - Uses ContactsService state (no local arrays)
   - “Edit contacts” modal with 2 sections:
     (Available contacts) + (Your contacts)
============================ */

import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewChildren,
  QueryList,
  AfterViewInit,
} from '@angular/core';

import { ContactsService, ContactsTab, PhoneAppContact } from '../contacts.service'; 

type StatusKind = 'taken' | 'postponed' | 'missed' | 'done';
type MessageKind = 'status' | 'alert';

@Component({
  selector: 'app-persona1contacts',
  templateUrl: './persona1contacts.component.html',
  styleUrls: ['./persona1contacts.component.scss'],
})
export class Persona1contactsComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('carouselWrap', { static: false }) carouselWrap?: ElementRef<HTMLDivElement>;
  @ViewChildren('carouselItem') carouselItems?: QueryList<ElementRef<HTMLDivElement>>;

    currentTime = '';
  currentDayLabel = '';
  private clockTimerId: number | null = null;

  constructor(public contacts: ContactsService) {}

  private titles: Record<ContactsTab, string> = {
    care: 'Emergency contacts',
    doctors: 'Doctors',
    pharmacies: 'Pharmacies',
  };

 
  isDragging = false;
  translateX = 0;
  private dragStartX = 0;
  private dragStartTranslateX = 0;

  
  sentMessageText = '';
  sentMessageKind: MessageKind = 'status';
  private sentMsgTimeoutId: number | null = null;

 
  sosOpen = false;


  editOpen = false;
  editQuery = '';
  filteredAvailableContacts: PhoneAppContact[] = [];

  /* ========= Service-backed state ========= */

  get activeTab(): ContactsTab {
    return this.contacts.activeTab;
  }
  set activeTab(v: ContactsTab) {
    this.contacts.activeTab = v;
  }

  get activeContactIndex(): number {
    return this.contacts.activeContactIndex;
  }
  set activeContactIndex(v: number) {
    this.contacts.activeContactIndex = v;
  }

  get emergencyContacts() {
    return this.contacts.emergencyContacts;
  }

  get doctors() {
    return this.contacts.doctorsList;
  }

  get yourPharmacies() {
    return this.contacts.yourPharmacies;
  }

  get nearbyPharmacies() {
    return this.contacts.nearbyPharmacies;
  }

  get availableContacts() {
    return this.contacts.phoneAppContacts;
  }

  ngOnInit(): void {
     this.updateNow();
    this.clockTimerId = window.setInterval(() => this.updateNow(), 30_000);
    this.refreshAvailableContacts();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.snapToIndex(this.activeContactIndex, false), 0);

    this.carouselItems?.changes.subscribe(() => {
      setTimeout(() => this.snapToIndex(this.activeContactIndex, false), 0);
    });
  }

  ngOnDestroy(): void {
     if (this.clockTimerId !== null) {
      window.clearInterval(this.clockTimerId);
      this.clockTimerId = null;
    }

    if (this.sentMsgTimeoutId !== null) window.clearTimeout(this.sentMsgTimeoutId);
  }

  private updateNow(): void {
    const now = new Date();
    this.currentTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    this.currentDayLabel = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }
  
  @HostListener('window:resize')
  onResize(): void {
    this.snapToIndex(this.activeContactIndex, false);
  }

  get mainTitle(): string {
    return this.titles[this.activeTab];
  }

  selectTab(tab: ContactsTab): void {
    this.activeTab = tab;
    this.clearSentBanner();
    this.closeSos();

    if (tab === 'care') {
      setTimeout(() => this.snapToIndex(this.activeContactIndex, false), 0);
    }
  }

  get currentContact() {
    if (this.emergencyContacts.length === 0) return { id: 'none', name: 'No contacts', avatarUrl: '' };
    return this.emergencyContacts[this.activeContactIndex];
  }

  /* ===== Carousel snap ===== */

  private snapToIndex(index: number, animate: boolean): void {
    const wrap = this.carouselWrap?.nativeElement;
    const items = this.carouselItems?.toArray() ?? [];
    if (!wrap || items.length === 0 || !items[index]) return;

    const wrapCenter = wrap.clientWidth / 2;
    const el = items[index].nativeElement;
    const itemCenterInRow = el.offsetLeft + el.offsetWidth / 2;

    const targetTranslate = wrapCenter - itemCenterInRow;

    if (!animate) {
      const was = this.isDragging;
      this.isDragging = true;
      this.translateX = targetTranslate;
      this.isDragging = was;
      return;
    }

    this.translateX = targetTranslate;
  }

  private getNearestIndexToCenter(): number {
    const wrap = this.carouselWrap?.nativeElement;
    const items = this.carouselItems?.toArray() ?? [];
    if (!wrap || items.length === 0) return this.activeContactIndex;

    const wrapCenter = wrap.clientWidth / 2;

    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let i = 0; i < items.length; i++) {
      const el = items[i].nativeElement;
      const centerInWrap = el.offsetLeft + el.offsetWidth / 2 + this.translateX;
      const d = Math.abs(centerInWrap - wrapCenter);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  getCarouselAvatarStyle(i: number): Record<string, string | number> {
    const wrap = this.carouselWrap?.nativeElement;
    const items = this.carouselItems?.toArray() ?? [];
    if (!wrap || items.length === 0 || !items[i]) {
      const isSel = i === this.activeContactIndex;
      return { transform: isSel ? 'scale(1.04)' : 'scale(0.74)', opacity: isSel ? 1 : 0.82 };
    }

    const wrapCenter = wrap.clientWidth / 2;
    const el = items[i].nativeElement;
    const centerInWrap = el.offsetLeft + el.offsetWidth / 2 + this.translateX;

    const dist = Math.abs(centerInWrap - wrapCenter);
    const maxDist = el.offsetWidth * 2.2;
    const proximity = this.clamp(1 - dist / maxDist, 0, 1);

    const scale = 0.72 + 0.32 * proximity;
    const opacity = 0.72 + 0.28 * proximity;

    return { transform: `scale(${scale})`, opacity };
  }

  /* ===== Keyboard / wheel ===== */

  onHeroKeydown(ev: KeyboardEvent): void {
    if (this.emergencyContacts.length < 2) return;

    if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      this.stepNext();
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      this.stepPrev();
    }
  }

  onWheel(ev: WheelEvent): void {
    if (this.emergencyContacts.length < 2) return;
    if (this.isDragging) return;

    const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
    if (Math.abs(delta) < 10) return;

    if (delta > 0) this.stepNext();
    else this.stepPrev();
  }

  private stepNext(): void {
    const n = this.emergencyContacts.length;
    this.activeContactIndex = this.clamp(this.activeContactIndex + 1, 0, n - 1);
    this.snapToIndex(this.activeContactIndex, true);
    this.clearSentBanner();
  }

  private stepPrev(): void {
    const n = this.emergencyContacts.length;
    this.activeContactIndex = this.clamp(this.activeContactIndex - 1, 0, n - 1);
    this.snapToIndex(this.activeContactIndex, true);
    this.clearSentBanner();
  }

  /* ===== Drag ===== */

  onTouchStart(ev: TouchEvent): void {
    if (this.emergencyContacts.length < 2) return;
    this.beginDrag(ev.touches[0]?.clientX ?? 0);
  }

  onTouchMove(ev: TouchEvent): void {
    if (!this.isDragging) return;
    const x = ev.touches[0]?.clientX ?? this.dragStartX;
    this.updateDrag(x);
    ev.preventDefault();
  }

  onTouchEnd(): void {
    if (!this.isDragging) return;
    this.endDrag();
  }

  onMouseDown(ev: MouseEvent): void {
    if (this.emergencyContacts.length < 2) return;
    this.beginDrag(ev.clientX);
  }

  onMouseMove(ev: MouseEvent): void {
    if (!this.isDragging) return;
    this.updateDrag(ev.clientX);
  }

  onMouseUp(): void {
    if (!this.isDragging) return;
    this.endDrag();
  }

  private beginDrag(clientX: number): void {
    this.isDragging = true;
    this.dragStartX = clientX;
    this.dragStartTranslateX = this.translateX;
  }

  private updateDrag(clientX: number): void {
    const dx = clientX - this.dragStartX;
    this.translateX = this.dragStartTranslateX + dx;

    const nearest = this.getNearestIndexToCenter();
    if (nearest !== this.activeContactIndex) {
      this.activeContactIndex = nearest;
      this.clearSentBanner();
    }
  }

  private endDrag(): void {
    this.isDragging = false;
    this.snapToIndex(this.activeContactIndex, true);
  }

  selectByTapIndex(i: number): void {
    if (this.isDragging) return;
    this.activeContactIndex = this.clamp(i, 0, this.emergencyContacts.length - 1);
    this.snapToIndex(this.activeContactIndex, true);
    this.clearSentBanner();
  }

  /* ============================
     Edit Contacts modal
  ============================ */

  openEditContacts(): void {
    this.editOpen = true;
    this.editQuery = '';
    this.refreshAvailableContacts();
  }

  closeEditContacts(): void {
    this.editOpen = false;
  }

  onEditInput(ev: Event): void {
    this.editQuery = (ev.target as HTMLInputElement).value;
    this.refreshAvailableContacts();
  }

  private refreshAvailableContacts(): void {
    const q = (this.editQuery || '').trim().toLowerCase();
    if (!q) {
      this.filteredAvailableContacts = [...this.availableContacts];
      return;
    }

    this.filteredAvailableContacts = this.availableContacts.filter((c) => {
      return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
    });
  }

  addContactFromAvailable(contactId: string): void {
    this.contacts.addFromPhoneList(contactId);
    this.refreshAvailableContacts();

    if (this.activeTab === 'care') {
      setTimeout(() => this.snapToIndex(this.activeContactIndex, true), 0);
    }
  }

  removeCareContact(id: string): void {
    this.contacts.removeEmergencyContact(id);
    this.refreshAvailableContacts();
    setTimeout(() => this.snapToIndex(this.activeContactIndex, false), 0);
  }

  removeDoctorContact(id: string): void {
    this.contacts.removeDoctor(id);
    this.refreshAvailableContacts();
  }

  /* ===== Pharmacies ===== */

  addNearbyPharmacy(pharmacyId: string): void {
    this.contacts.addNearbyPharmacyToYourList(pharmacyId);
  }

  /* ===== Messaging ===== */

  sendStatus(kind: StatusKind): void {
    const label = this.statusLabel(kind);
    this.sentMessageKind = 'status';
    this.showSentBanner(`${this.currentContact.name} has been notified: ${label}.`);
  }

  sendAlert(): void {
    this.sentMessageKind = 'alert';
    this.sosOpen = true;
    this.clearSentBanner();
  }

  closeSos(): void {
    this.sosOpen = false;
  }

  private statusLabel(kind: StatusKind): string {
    switch (kind) {
      case 'taken':
        return 'Medication taken on schedule';
      case 'postponed':
        return 'Medication postponed';
      case 'missed':
        return 'Medication missed';
      case 'done':
        return 'All doses completed for today';
    }
  }

  private showSentBanner(text: string): void {
    this.sentMessageText = text;

    if (this.sentMsgTimeoutId !== null) window.clearTimeout(this.sentMsgTimeoutId);

    this.sentMsgTimeoutId = window.setTimeout(() => {
      this.sentMessageText = '';
      this.sentMsgTimeoutId = null;
    }, 3000);
  }

  private clearSentBanner(): void {
    this.sentMessageText = '';
    if (this.sentMsgTimeoutId !== null) {
      window.clearTimeout(this.sentMsgTimeoutId);
      this.sentMsgTimeoutId = null;
    }
  }

  private clamp(v: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, v));
  }
}
