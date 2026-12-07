import { Component, OnInit } from '@angular/core';
import { TodayService } from '../../../services/today.service';

interface Contact {
  name: string;
  avatar: string;
}

@Component({
  selector: 'app-emergency-contacts',
  templateUrl: './emergencyContacts.component.html',
  styleUrls: ['./emergencyContacts.component.scss']
})
export class EmergencyContactsComponent implements OnInit {

  contacts: Contact[] = [
    { name: 'Maria', avatar: 'assets/icons/skouliki.gif' },
    { name: 'Doctor', avatar: 'assets/icons/doctor.gif' },
    { name: 'Katerina', avatar: 'assets/icons/cats.gif' },
    { name: 'Nikos', avatar: 'assets/icons/plant.gif' }
  ];

  activeIndex = 1;

  lastActionMessage = '';
  lastStatusType: 'success' | 'neutral' | 'danger' | null = null;

  todayDoses: any[] = [];

  dailyStatus: 'calm' | 'warning' | 'critical' = 'calm';

  constructor(private todayService: TodayService) {}

  /*CONTACT CAROUSEL*/

  get visibleContacts() {
    const total = this.contacts.length;
    const left = (this.activeIndex - 1 + total) % total;
    const right = (this.activeIndex + 1) % total;

    return [
      this.contacts[left],
      this.contacts[this.activeIndex],
      this.contacts[right]
    ];
  }

  setActiveFromVisible(position: number) {
    if (position === 1) return;

    if (position === 0) {
      this.activeIndex =
        (this.activeIndex - 1 + this.contacts.length) % this.contacts.length;
    }

    if (position === 2) {
      this.activeIndex =
        (this.activeIndex + 1) % this.contacts.length;
    }

    if (navigator.vibrate) navigator.vibrate(20);
  }

  /*PAGE INIT  */

  ngOnInit() {
    this.loadTodayDoses();
  }

  loadTodayDoses() {
    const today = new Date().toISOString().split('T')[0];

    this.todayService.getDoses(today).subscribe(doses => {
      this.todayDoses = doses;
      this.calculateDailyStatus();
    });
  }

  /*CORE LOGIC  */

  calculateDailyStatus() {
    const now = new Date();

    let missed = 0;
    let pending = 0;

    for (const d of this.todayDoses) {
      if (d.status === 'taken') continue;

      const doseTime = new Date(`${d.date}T${d.time}`);
      if (doseTime < now) missed++;
      else pending++;
    }

    if (missed > 0) this.dailyStatus = 'critical';
    else if (pending > 0) this.dailyStatus = 'warning';
    else this.dailyStatus = 'calm';
  }

  /*  BUTTON ACTIONS */

  sendStatus(status: string) {
    if (status.includes('missed')) this.lastStatusType = 'danger';
    else if (status.includes('postponed')) this.lastStatusType = 'neutral';
    else this.lastStatusType = 'success';

    this.lastActionMessage =
      `Status sent to ${this.visibleContacts[1].name}`;

    setTimeout(() => {
      this.lastActionMessage = '';
    }, 2500);
  }

  alertContact() {
    const name = this.visibleContacts[1].name;
    const message = this.buildAlertMessage();

    this.lastActionMessage = `Alert sent to ${name}: ${message}`;

    setTimeout(() => {
      this.lastActionMessage = '';
    }, 4000);
  }

  /*MESSAGE BUILDER  */

  buildAlertMessage(): string {
    const now = new Date();

    let missed = 0;
    let pending = 0;
    const total = this.todayDoses.length;

    for (const d of this.todayDoses) {
      if (d.status === 'taken') continue;

      const doseTime = new Date(`${d.date}T${d.time}`);
      if (doseTime < now) missed++;
      else pending++;
    }

    if (missed > 0) {
      return `${missed} medication${missed > 1 ? 's were' : ' was'} missed today.`;
    }

    if (pending > 0) {
      return `${pending} medication${pending > 1 ? 's are' : ' is'} still pending today.`;
    }

    if (total > 0) {
      return `All ${total} medications were taken on time today.`;
    }

    return 'No medication activity recorded today.';
  }

  get completionButtonLabel(): string {
    if (this.dailyStatus === 'critical') {
      return 'Some medications were missed today';
    }

    if (this.dailyStatus === 'warning') {
      return 'Medications still pending today';
    }

    return 'All doses done for today';
  }

}
