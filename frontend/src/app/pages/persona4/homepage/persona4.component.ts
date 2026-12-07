import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild
} from '@angular/core';

interface DayItem {
  date: Date;        // full date
  dayNumber: number; // e.g. 21
  label: string;     // e.g. MON, TUE
}

@Component({
  selector: 'app-persona4',
  templateUrl: './persona4.component.html',
  styleUrls: ['./persona4.component.scss']
})
export class Persona4Component implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('dateStrip', { static: false })
  dateStrip!: ElementRef<HTMLDivElement>;

  days: DayItem[] = [];

  // which index is currently active / big
  activeIndex = 1; // 0 = yesterday, 1 = today

  private scrollListener?: () => void;
  private ticking = false;

  // minimum scrollLeft so you can’t center yesterday
  private todayScrollLeft = 0;

  constructor() {}

  ngOnInit(): void {
    this.generateDays();
    this.activeIndex = 1; // today starts active
  }

  ngAfterViewInit(): void {
    const stripEl = this.dateStrip?.nativeElement;
    if (!stripEl) return;

    const handler = () => {
      // clamp: never scroll left enough to center yesterday
      if (stripEl.scrollLeft < this.todayScrollLeft) {
        stripEl.scrollLeft = this.todayScrollLeft;
        return;
      }

      if (this.ticking) return;
      this.ticking = true;

      window.requestAnimationFrame(() => {
        this.updateActiveCard();
        this.ticking = false;
      });
    };

    stripEl.addEventListener('scroll', handler);
    this.scrollListener = () => stripEl.removeEventListener('scroll', handler);

    // Wait for layout, then center on "today" (index 1)
    setTimeout(() => {
      this.centerTodayCard();
      this.updateActiveCard();
    }, 0);
  }

  ngOnDestroy(): void {
    if (this.scrollListener) {
      this.scrollListener();
    }
  }

  /** Build 8 days: yesterday, today, next 6 days */
  private generateDays(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const labels = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    const makeDayItem = (d: Date): DayItem => ({
      date: new Date(d),
      dayNumber: d.getDate(),
      label: labels[d.getDay()]
    });

    const result: DayItem[] = [];

    // Yesterday
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    result.push(makeDayItem(yesterday));

    // Today + next 6 days
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      result.push(makeDayItem(d));
    }

    // Exactly 8 items: 0 = yesterday, 1 = today, 2..7 = next 6
    this.days = result.slice(0, 8);
  }

  /** Scroll so that today's card (index 1) is visually centered */
  private centerTodayCard(): void {
    const stripEl = this.dateStrip?.nativeElement;
    if (!stripEl) return;

    const cards = Array.from(
      stripEl.querySelectorAll<HTMLElement>('.day-card')
    );
    if (cards.length < 2) return;

    const todayCard = cards[1]; // index 1 = today

    const cardCenter =
      todayCard.offsetLeft + todayCard.offsetWidth / 2;

    const targetScrollLeft = cardCenter - stripEl.clientWidth / 2;

    this.todayScrollLeft = targetScrollLeft; // clamp threshold
    stripEl.scrollLeft = targetScrollLeft;
  }

  /** Find the card closest to the center of the strip and mark it active */
  private updateActiveCard(): void {
    const stripEl = this.dateStrip?.nativeElement;
    if (!stripEl) return;

    const cards = Array.from(
      stripEl.querySelectorAll<HTMLElement>('.day-card')
    );
    if (!cards.length) return;

    const stripCenter = stripEl.clientWidth / 2;

    let closestIndex = this.activeIndex;
    let closestDist = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const cardCenter =
        card.offsetLeft + card.offsetWidth / 2 - stripEl.scrollLeft;

      const dist = Math.abs(cardCenter - stripCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIndex = index;
      }
    });

    this.activeIndex = closestIndex;
  }
}
