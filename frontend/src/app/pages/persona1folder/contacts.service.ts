import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/* ===== Generic stream (used by report page etc.) ===== */
export type ContactType = 'care' | 'doctor' | 'pharmacy';

export interface Contact {
  id: number;
  name: string;
  type: ContactType;
  role?: string;
}

/* ===== Persona 1 models ===== */
export type ContactsTab = 'care' | 'doctors' | 'pharmacies';

export interface EmergencyContact {
  id: string;
  name: string;
  avatarUrl: string;
  phone?: string;
  meta?: string;
}

export interface DoctorContact {
  id: string;
  name: string;
  specialty: string;
  nextAppointment: string;
  phone?: string;
  meta?: string;
  location?: string;
}

export interface Pharmacy {
  id: string;
  name: string;
  details: string;

  type?: string;
  meta?: string;
  location?: string;
  avatarUrl?: string;
}

export interface NearbyPharmacy {
  id: string;
  name: string;
  distance: string;
  hours: string;

  type?: string;
  meta?: string;
  location?: string;
  avatarUrl?: string;
}

export interface PhoneAppContact {
  id: string;
  name: string;
  phone: string;
  avatarUrl: string;
  isDoctor: boolean;
  specialty?: string;
  meta?: string;
  location?: string;
}

export interface DoctorAppointment {
  id: string;
  iso: string; // ISO timestamp
}

export interface DoctorNote {
  id: string;
  text: string;
  createdAt: string; // ISO timestamp
}

/* ===== Pharmacies: refills ===== */
export type RefillDeliveryMode = 'pickup' | 'delivery';
export type RefillUrgency = 'normal' | 'urgent';
export type RefillStatus = 'pending' | 'prepared' | 'ready';

export interface PharmacyRefillItem {
  key: string;
  name: string;
  strength: string;
  qty: number;
  dailyDose: number;
}

export interface PharmacyRefillRequest {
  id: string;
  pharmacyId: string;
  createdAt: string;
  status: RefillStatus;
  mode: RefillDeliveryMode;
  urgency: RefillUrgency;
  items: PharmacyRefillItem[];
  message?: string;
}

type PersonaState = {
  activeTab: ContactsTab;
  activeContactIndex: number;
  emergencyContacts: EmergencyContact[];
  doctors: DoctorContact[];
  yourPharmacies: Pharmacy[];
  nearbyPharmacies: NearbyPharmacy[];
  phoneAppContacts: PhoneAppContact[];

  // per-doctor data
  doctorAppointmentsById: Record<string, DoctorAppointment[]>;
  doctorNotesById: Record<string, DoctorNote[]>;

  // per-pharmacy refill data
  pharmacyRefillsById: Record<string, PharmacyRefillRequest[]>;
};

@Injectable({ providedIn: 'root' })
export class ContactsService {
  /* ============================
      Generic contacts stream
  ============================ */
  private contacts: Contact[] = [
    { id: 1, name: 'Katerina', type: 'care', role: 'Daughter' },
    { id: 2, name: 'Dr. Papadakis', type: 'doctor', role: 'Cardiologist' },
    { id: 3, name: 'Dr. Papadopoulou', type: 'doctor', role: 'Endocrinologist' },
  ];

  private contactsSubject = new BehaviorSubject<Contact[]>(this.contacts);
  readonly contacts$ = this.contactsSubject.asObservable();

  getByTypes(types: ContactType[]): Observable<Contact[]> {
    return this.contacts$.pipe(map((list) => list.filter((c) => types.includes(c.type))));
  }

  addContact(contact: Omit<Contact, 'id'>): void {
    const newContact: Contact = { ...contact, id: Date.now() };
    this.contacts = [...this.contacts, newContact];
    this.contactsSubject.next(this.contacts);
  }

  /* ============================
      Persona 1 state
  ============================ */

  private state: PersonaState = {
    activeTab: 'care',
    activeContactIndex: 0,

    emergencyContacts: [
      { id: 'katerina', name: 'Katerina', avatarUrl: 'assets/icons/doctor.gif', phone: '+30 69 XXXX XXXX', meta: 'Daughter' },
      { id: 'maria', name: 'Maria', avatarUrl: 'assets/icons/plant.gif', phone: '+30 69 XXXX XXXX', meta: 'Daughter' },
      { id: 'nikos', name: 'Nikos', avatarUrl: 'assets/icons/cats.gif', phone: '+30 69 XXXX XXXX', meta: 'Son' },
    ],

    doctors: [
      { id: 'papadakis', name: 'Dr. Papadakis', specialty: 'Cardiologist', nextAppointment: 'Not scheduled', meta: 'Expert in blood pressure & heart rhythm', location: 'General Hospital – Cardiology clinic, Room 205' },
      { id: 'papadopoulou', name: 'Dr. Papadopoulou', specialty: 'Endocrinologist', nextAppointment: 'Not scheduled', meta: 'Hormones, thyroid & glucose management', location: 'City Clinic – Endocrinology unit, Room 3B' },
    ],

    yourPharmacies: [
      {
        id: 'green-cross',
        name: 'Green Cross Pharmacy',
        details: 'Refills available: ACE inhibitors, Glucophage',
        type: 'Local pharmacy',
        meta: 'Helps you refill prescriptions & prepares medication packs',
        location: 'Green Cross Pharmacy – City Center',
        avatarUrl: 'assets/icons/greencross.png',
      },
      {
        id: 'city-center',
        name: 'City Center Pharmacy',
        details: 'Refills available: Beta blockers, ARB',
        type: 'Local pharmacy',
        meta: 'Fast service • Delivery available on request',
        location: 'City Center Pharmacy – Main Square',
        avatarUrl: 'assets/icons/citycenter.png',
      },
    ],

    nearbyPharmacies: [
      { id: 'ph-1', name: 'Panormou Pharmacy', distance: '0.4 km', hours: 'Open until 21:00', avatarUrl: 'assets/icons/panormou.png' },
      { id: 'ph-2', name: '24h Care Pharmacy', distance: '1.2 km', hours: 'Open 24 hours', avatarUrl: 'assets/icons/24hcare.png' }, 
      { id: 'ph-3', name: 'Kifisias Health Pharmacy', distance: '2.0 km', hours: 'Open until 20:30', avatarUrl: 'assets/icons/kifisias.png' },
    ],

    phoneAppContacts: [
      { id: 'c-1', name: 'Katerina Georgiou', phone: '+30 69 XXXX XXXX', avatarUrl: 'assets/icons/plant.gif', isDoctor: false, meta: 'Niece' },
      { id: 'c-2', name: 'Dr. Iason Markou', phone: '+30 69 XXXX XXXX', avatarUrl: 'assets/icons/doctor.gif', isDoctor: true, specialty: 'Neurologist', meta: 'Brain and nervous system specialist', location: 'City Clinic – Neurology unit, Room 12A' },
      { id: 'c-3', name: 'Maria Nikolaou', phone: '+30 69 XXXX XXXX', avatarUrl: 'assets/icons/cats.gif', isDoctor: false, meta: 'Family Friend' },
      { id: 'c-4', name: 'Dr. Elpida Kosta', phone: '+30 69 XXXX XXXX', avatarUrl: 'assets/icons/doctor.gif', isDoctor: true, specialty: 'General Practitioner', meta: 'Primary care physician', location: 'Downtown Health Center – General Practice, Room 7' },
    ],

    doctorAppointmentsById: {
      papadakis: [],
      papadopoulou: [],
    },
    doctorNotesById: {
      papadakis: [],
      papadopoulou: [],
    },

    // per-pharmacy refill state 
    pharmacyRefillsById: {
      'green-cross': [],
      'city-center': [],
    },
  };

  private stateSubject = new BehaviorSubject<PersonaState>(this.state);
  readonly state$ = this.stateSubject.asObservable();

  
  get activeTab(): ContactsTab { return this.state.activeTab; }
  set activeTab(v: ContactsTab) { this.patchState({ activeTab: v }); }

  get activeContactIndex(): number { return this.state.activeContactIndex; }
  set activeContactIndex(v: number) {
    const max = Math.max(0, this.state.emergencyContacts.length - 1);
    this.patchState({ activeContactIndex: this.clamp(v, 0, max) });
  }

  get emergencyContacts(): EmergencyContact[] { return this.state.emergencyContacts; }
  get doctorsList(): DoctorContact[] { return this.state.doctors; }
  get yourPharmacies(): Pharmacy[] { return this.state.yourPharmacies; }
  get nearbyPharmacies(): NearbyPharmacy[] { return this.state.nearbyPharmacies; }
  get phoneAppContacts(): PhoneAppContact[] { return this.state.phoneAppContacts; }

  /* ============================
     Doctor Notes + Appointments
  ============================ */

  getDoctorAppointments(doctorId: string): DoctorAppointment[] {
    const list = this.state.doctorAppointmentsById[doctorId] || [];
    return [...list].sort((a, b) => new Date(a.iso).getTime() - new Date(b.iso).getTime());
  }

  addDoctorAppointment(doctorId: string, iso: string): void {
    const ap: DoctorAppointment = { id: `ap-${Date.now()}-${Math.random().toString(16).slice(2)}`, iso };

    const beforeMap = this.state.doctorAppointmentsById;
    const before = beforeMap[doctorId] || [];

    if (before.some(x => x.iso === iso)) return;

    const nextMap: Record<string, DoctorAppointment[]> = {
      ...beforeMap,
      [doctorId]: [...before, ap],
    };

    this.patchState({ doctorAppointmentsById: nextMap });
  }

  cancelDoctorAppointment(doctorId: string, appointmentId: string): void {
    const beforeMap = this.state.doctorAppointmentsById;
    const before = beforeMap[doctorId] || [];
    const next = before.filter(a => a.id !== appointmentId);

    const nextMap: Record<string, DoctorAppointment[]> = { ...beforeMap, [doctorId]: next };
    this.patchState({ doctorAppointmentsById: nextMap });
  }

  getDoctorNotes(doctorId: string): DoctorNote[] {
    const list = this.state.doctorNotesById[doctorId] || [];
    return [...list];
  }

  addDoctorNote(doctorId: string, text: string): void {
    const t = (text || '').trim();
    if (!t) return;

    const note: DoctorNote = {
      id: `note-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      text: t,
      createdAt: new Date().toISOString(),
    };

    const beforeMap = this.state.doctorNotesById;
    const before = beforeMap[doctorId] || [];

    const nextMap: Record<string, DoctorNote[]> = {
      ...beforeMap,
      [doctorId]: [...before, note],
    };

    this.patchState({ doctorNotesById: nextMap });
  }

  clearDoctorNotes(doctorId: string): void {
    const beforeMap = this.state.doctorNotesById;
    const nextMap: Record<string, DoctorNote[]> = { ...beforeMap, [doctorId]: [] };
    this.patchState({ doctorNotesById: nextMap });
  }

  /* ============================
     Pharmacies: per-pharmacy refills
  ============================ */

  getPharmacyRefills(pharmacyId: string): PharmacyRefillRequest[] {
    const list = this.state.pharmacyRefillsById[pharmacyId] || [];
    return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  addPharmacyRefill(
    pharmacyId: string,
    req: Omit<PharmacyRefillRequest, 'id' | 'createdAt' | 'pharmacyId' | 'status'> & { status?: RefillStatus }
  ): void {
    const createdAt = new Date().toISOString();

    const request: PharmacyRefillRequest = {
      id: `rf-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      pharmacyId,
      createdAt,
      status: req.status ?? 'pending',
      mode: req.mode,
      urgency: req.urgency,
      items: req.items,
      message: req.message?.trim() ? req.message.trim() : undefined,
    };

    const beforeMap = this.state.pharmacyRefillsById;
    const before = beforeMap[pharmacyId] || [];

    const nextMap: Record<string, PharmacyRefillRequest[]> = {
      ...beforeMap,
      [pharmacyId]: [request, ...before],
    };

    this.patchState({ pharmacyRefillsById: nextMap });
  }

  cancelPharmacyRefill(pharmacyId: string, refillId: string): void {
    const beforeMap = this.state.pharmacyRefillsById;
    const before = beforeMap[pharmacyId] || [];
    const next = before.filter(r => r.id !== refillId);

    const nextMap: Record<string, PharmacyRefillRequest[]> = { ...beforeMap, [pharmacyId]: next };
    this.patchState({ pharmacyRefillsById: nextMap });
  }
removeYourPharmacy(pharmacyId: string): void {
  const removed = this.state.yourPharmacies.find(p => p.id === pharmacyId);
  if (!removed) return;

  const yourNext = this.state.yourPharmacies.filter(p => p.id !== pharmacyId);

 
  let nearbyNext = this.state.nearbyPharmacies;

  const alreadyInNearby = nearbyNext.some(np => np.id === removed.id);
  if (!alreadyInNearby) {
    nearbyNext = [
      {
        id: removed.id,
        name: removed.name,
        distance: removed.location || 'Unknown distance',
        hours: 'Available',

       
        avatarUrl: removed.avatarUrl,
        type: removed.type,
        meta: removed.meta,
        location: removed.location,
      },
      ...nearbyNext,
    ];
  }

  this.patchState({
    yourPharmacies: yourNext,
    nearbyPharmacies: nearbyNext,
  });
}



  /* ============================
     Add/ remove contacts 
  ============================ */

  addFromPhoneList(contactId: string): void {
    const c = this.state.phoneAppContacts.find((x) => x.id === contactId);
    if (!c) return;

    const phoneNext = this.state.phoneAppContacts.filter((x) => x.id !== contactId);

    if (c.isDoctor) {
      const doctorsNext: DoctorContact[] = [
        ...this.state.doctors,
        {
          id: c.id,
          name: c.name.startsWith('Dr.') ? c.name : `Dr. ${c.name}`,
          specialty: c.specialty || 'Doctor',
          nextAppointment: 'Not scheduled',
          phone: c.phone,
          meta: c.meta || 'Your doctor • Expert medical support',
          location: c.location || 'Location not set',
        },
      ];

    
      const apMap = { ...this.state.doctorAppointmentsById, [c.id]: this.state.doctorAppointmentsById[c.id] || [] };
      const notesMap = { ...this.state.doctorNotesById, [c.id]: this.state.doctorNotesById[c.id] || [] };

      this.patchState({
        phoneAppContacts: phoneNext,
        doctors: doctorsNext,
        activeTab: 'doctors',
        doctorAppointmentsById: apMap,
        doctorNotesById: notesMap,
      });
      return;
    }

    const careNext: EmergencyContact[] = [
      ...this.state.emergencyContacts,
      { id: c.id, name: c.name, avatarUrl: c.avatarUrl, phone: c.phone },
    ];

    this.patchState({
      phoneAppContacts: phoneNext,
      emergencyContacts: careNext,
      activeContactIndex: careNext.length - 1,
      activeTab: 'care',
    });
  }

  removeEmergencyContact(id: string): void {
    const before = this.state.emergencyContacts;
    const idx = before.findIndex((c) => c.id === id);
    if (idx === -1) return;

    const removed = before[idx];
    const removedPhone = removed.phone ?? '—';
    const next = before.filter((c) => c.id !== id);

    let nextIndex = this.state.activeContactIndex;
    if (next.length === 0) nextIndex = 0;
    else if (idx < nextIndex) nextIndex = nextIndex - 1;
    else if (idx === nextIndex) nextIndex = Math.min(nextIndex, next.length - 1);

    let phoneNext = this.state.phoneAppContacts;
    if (!phoneNext.some((p) => p.id === removed.id)) {
      phoneNext = [
        ...phoneNext,
        {
          id: removed.id,
          name: removed.name,
          phone: removedPhone,
          avatarUrl: removed.avatarUrl,
          isDoctor: false,
        },
      ];
    }

    this.patchState({
      emergencyContacts: next,
      activeContactIndex: nextIndex,
      phoneAppContacts: phoneNext,
    });
  }

  removeDoctor(id: string): void {
    const before = this.state.doctors;
    const removed = before.find((d) => d.id === id);
    if (!removed) return;

    const removedPhone = removed.phone ?? '—';
    const next = before.filter((d) => d.id !== id);

    let phoneNext = this.state.phoneAppContacts;
    if (!phoneNext.some((p) => p.id === removed.id)) {
      phoneNext = [
        ...phoneNext,
        {
          id: removed.id,
          name: removed.name,
          phone: removedPhone,
          avatarUrl: 'assets/icons/doctor.gif',
          isDoctor: true,
          specialty: removed.specialty,
        },
      ];
    }

    this.patchState({ doctors: next, phoneAppContacts: phoneNext });
  }

  /* ============================
     Pharmacies: add nearby to your list 
  ============================ */

  addNearbyPharmacyToYourList(pharmacyId: string): void {
    const np = this.state.nearbyPharmacies.find((p) => p.id === pharmacyId);
    if (!np) return;

    const yourNext: Pharmacy[] = [
      ...this.state.yourPharmacies,
      {
        id: np.id,
        name: np.name,
        details: `Selected from near you • ${np.distance} • ${np.hours}`,
        type: 'Local pharmacy',
        meta: 'Selected from nearby pharmacies',
        location: `${np.name}`,
        avatarUrl: np.avatarUrl,
      },
    ];

    const nearbyNext = this.state.nearbyPharmacies.filter((p) => p.id !== pharmacyId);

    
    const refillMap = {
      ...this.state.pharmacyRefillsById,
      [np.id]: this.state.pharmacyRefillsById[np.id] || [],
    };

    this.patchState({ yourPharmacies: yourNext, nearbyPharmacies: nearbyNext, pharmacyRefillsById: refillMap });
  }

 
  private patchState(patch: Partial<PersonaState>): void {
    const merged: PersonaState = { ...this.state, ...patch };

    const maxIdx = Math.max(0, merged.emergencyContacts.length - 1);
    merged.activeContactIndex = this.clamp(merged.activeContactIndex, 0, maxIdx);

    this.state = merged;
    this.stateSubject.next(this.state);
  }

  private clamp(v: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, v));
  }
}
