import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  AfterViewInit
} from '@angular/core';
import { TodayService } from '../../../services/today.service';

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss']
})

export class HomepageComponent implements OnInit, AfterViewInit {

  @ViewChild('calendarContainer') calendarContainer!: ElementRef<HTMLElement>;
  @ViewChild('medScroll') medScroll!: ElementRef<HTMLElement>;

  weeks: { date: number; label: string; fullDate: string }[][] = [];
  selectedDate = '';

  visibleDoses: any[] = [];

  takenCount = 0;
  totalCount = 0;

  activeDoseIndex = 0;
  isPostponing = false;

  constructor(private todayService: TodayService) {}

  /*INIT*/

  ngOnInit(): void {
    this.setupWeeks();
    this.loadDoses();
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }


  ngAfterViewInit(): void {
    setTimeout(() => {
      this.calendarContainer?.nativeElement.scrollTo({ left: 0 });
    });
  }

  /*CALENDAR*/

  private setupWeeks(): void {
    const today = new Date();
    const monday = this.getMonday(today);

    this.weeks = [];

    for (let w = 0; w < 4; w++) {
      const week: any[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + w * 7 + d);

        week.push({
          date: date.getDate(),
          label: date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase(),
          fullDate: date.toISOString().split('T')[0]
        });
      }
      this.weeks.push(week);
    }

    this.selectedDate = today.toISOString().split('T')[0];
  }

  private getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  selectDay(day: any): void {
    this.selectedDate = day.fullDate;
    this.loadDoses();
  }

  /* DOSES*/
  loadDoses(): void {
    console.log('📅 selectedDate:', this.selectedDate);

    this.todayService.getDoses(this.selectedDate).subscribe(doses => {

      const list = doses.map(d => ({
        ...d,
        displayName: d.medicationId?.name || 'Medication'
      }));

      this.totalCount = list.length;
      this.takenCount = list.filter(d => d.status === 'taken').length;
      this.visibleDoses = list.filter(d => d.status !== 'taken');

      this.activeDoseIndex = this.computeNextIndex(this.visibleDoses);
      this.notifyNextDose();


      setTimeout(() => {
        this.scrollToActive();
      });

      this.centerActive();
    });
  }

  get isCompleted(): boolean {
    return this.totalCount > 0 && this.visibleDoses.length === 0;
  }

  /* ACTIONS */

  onTakeClick(dose: any): void {
    this.todayService.takeDose(dose._id).subscribe(() => {
      this.loadDoses();
    });
  }

  onPostponeClick(dose: any): void {
    this.isPostponing = true;

    this.todayService.postponeDose(dose._id, 15).subscribe(() => {
      setTimeout(() => (this.isPostponing = false), 500);
      this.loadDoses();
    });
  }

  /*SCROLL*/

  onMedScroll(event: Event): void {
    const container = event.target as HTMLElement;
    const center = container.getBoundingClientRect().top + container.clientHeight / 2;

    let closest = 0;
    let min = Infinity;

    const items = container.querySelectorAll<HTMLElement>('.med-item');

    items.forEach((el, i) => {
      const rect = el.getBoundingClientRect();
      const elCenter = rect.top + rect.height / 2;
      const dist = Math.abs(center - elCenter);

      if (dist < min) {
        min = dist;
        closest = i;
      }
    });

    this.activeDoseIndex = closest;
  }

  private centerActive(): void {
    setTimeout(() => {
      const container = this.medScroll?.nativeElement;
      const items = container?.querySelectorAll<HTMLElement>('.med-item');
      const active = items?.[this.activeDoseIndex];

      if (!container || !active) return;

      const top =
        active.offsetTop -
        (container.clientHeight - active.offsetHeight) / 2;

      container.scrollTo({ top, behavior: 'smooth' });
    });
  }

  /* NEXT LOGIC */

  private parseTimeToMinutes(t: string): number {
    const [hh, mm] = (t || '00:00').split(':').map(Number);
    return (hh || 0) * 60 + (mm || 0);
  }

  private nowMinutes(): number {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }

  private computeNextIndex(list: any[]): number {
    if (!list.length) return 0;

    let idx = list.findIndex(d => d.status === 'pending');
    if (idx !== -1) return idx;

    idx = list.findIndex(d => d.status === 'postponed');
    if (idx !== -1) return idx;

    return 0;
  }

  private scrollToActive() {
    const container = this.medScroll?.nativeElement;
    if (!container) return;

    const el = container.querySelector<HTMLElement>(
      `.med-item[data-index="${this.activeDoseIndex}"]`
    );
    if (!el) return;

    const top =
      el.offsetTop -
      (container.clientHeight - el.offsetHeight) / 2;

    container.scrollTo({
      top,
      behavior: 'smooth'
    });
  }

  private notifyNextDose(): void {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const next = this.visibleDoses[this.activeDoseIndex];
    if (!next) return;

    if (next.status !== 'pending') return;

    new Notification('💊 Medication Reminder', {
      body: `It’s time to take ${next.displayName} (${next.time})`,
      icon: 'assets/icons/pill.svg'
    });
  }


}

