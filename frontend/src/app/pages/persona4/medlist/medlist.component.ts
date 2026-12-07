import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild
} from '@angular/core';

interface MedItem {
  type: 'pill' | 'inhaler';
  name: string;
  time: string; // e.g. "12:05 AM"
}

@Component({
  selector: 'app-medlist',
  templateUrl: './medlist.component.html',
  styleUrls: ['./medlist.component.scss']
})
export class MedlistComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('medStrip', { static: false })
  medStrip!: ElementRef<HTMLDivElement>;

  meds: MedItem[] = [];

  // how many items from the top are "past" (0..meds.length)
  pastCount = 1;

  // index of the visually centered card
  activeIndex = 1;

  private minScrollTop = 0;

  // swipe tracking (shared by touch + mouse)
  private startX = 0;
  private startY = 0;
  private isSwiping = false;

  // for side gradient intensity
  swipeDirection: 'left' | 'right' | null = null;
  swipeProgress = 0; // 0..1

  // when true, cards fade out
  allDone = false;
  // when true, the "all done" message fades in
  showAllDoneMessage = false;

  // ========= action sheet (postpone / skip) =========
  showActionSheet = false;
  actionIndex: number | null = null;
  postponeOptions = [5, 10, 15, 20];
  selectedPostponeIndex = 0;
  private postponeBaseTime: Date | null = null;

  private scrollHandler?: () => void;

  ngOnInit(): void {
    this.meds = [
      { type: 'inhaler', name: 'INHALER', time: '08:00 AM' },
      { type: 'pill', name: 'VITAMIN B', time: '12:05 AM' },
      { type: 'inhaler', name: 'INHALER', time: '06:00 PM' }
    ];

    // first item is past
    this.pastCount = 1;
    // the "current" item is always the first upcoming = pastCount
    this.activeIndex = this.pastCount;

    this.allDone = false;
    this.showAllDoneMessage = false;
    this.showActionSheet = false;
    this.actionIndex = null;
  }

  ngAfterViewInit(): void {
    const strip = this.medStrip.nativeElement;

    const handler = () => {
      if (this.allDone) return;

      // never allow scrolling above the initial (current) center
      if (strip.scrollTop < this.minScrollTop) {
        strip.scrollTop = this.minScrollTop;
      }

      this.updateActiveCard();
    };

    strip.addEventListener('scroll', handler);
    this.scrollHandler = () => strip.removeEventListener('scroll', handler);

    setTimeout(() => {
      if (this.allDone) return;

      // make sure active card is the logical current one
      this.activeIndex = this.pastCount;

      // center the current card
      this.centerCard(this.activeIndex);

      // lock that position as the minimum scroll
      this.minScrollTop = strip.scrollTop;

      this.updateActiveCard();
    }, 0);
  }

  ngOnDestroy(): void {
    if (this.scrollHandler) {
      this.scrollHandler();
    }
  }

  // ===================== SHARED SWIPE CORE =====================

  private beginSwipe(x: number, y: number, index: number): void {
    // No swipe if everything is done or an action sheet is open
    if (
      this.allDone ||
      this.pastCount >= this.meds.length ||
      this.showActionSheet
    ) {
      return;
    }

    // Only allow swipe on the card that is:
    //  - currently centered (activeIndex)
    //  - and logically current (pastCount)
    if (index !== this.activeIndex || index !== this.pastCount) return;

    this.startX = x;
    this.startY = y;
    this.isSwiping = true;
    this.swipeDirection = null;
    this.swipeProgress = 0;
  }

  private updateSwipe(x: number, y: number, index: number): void {
    if (
      !this.isSwiping ||
      this.allDone ||
      this.showActionSheet ||
      index !== this.activeIndex ||
      index !== this.pastCount
    ) {
      return;
    }

    const deltaX = x - this.startX;
    const deltaY = y - this.startY;

    // if vertical movement dominates, ignore as swipe
    if (Math.abs(deltaY) > Math.abs(deltaX)) {
      this.swipeDirection = null;
      this.swipeProgress = 0;
      return;
    }

    if (Math.abs(deltaX) < 5) {
      this.swipeDirection = null;
      this.swipeProgress = 0;
      return;
    }

    this.swipeDirection = deltaX > 0 ? 'right' : 'left';

    const maxDist = 120; // distance for full gradient
    const amt = Math.min(1, Math.abs(deltaX) / maxDist);
    this.swipeProgress = amt;
  }

  private endSwipe(x: number, y: number, index: number): void {
    if (
      !this.isSwiping ||
      this.allDone ||
      this.showActionSheet ||
      index !== this.activeIndex ||
      index !== this.pastCount
    ) {
      this.resetSwipeVisuals();
      return;
    }

    this.isSwiping = false;

    const deltaX = x - this.startX;
    const deltaY = y - this.startY;

    // check if it was a horizontal swipe
    if (Math.abs(deltaX) < 40 || Math.abs(deltaY) > Math.abs(deltaX)) {
      this.resetSwipeVisuals();
      return;
    }

    const direction = deltaX > 0 ? 'right' : 'left';
    this.swipeDirection = direction;
    this.swipeProgress = 1;

    this.swipeOut(index, direction === 'right' ? 1 : -1);
  }

  private resetSwipeVisuals(): void {
    this.swipeDirection = null;
    this.swipeProgress = 0;
  }

  /**
   * Handle final swipe action:
   *  - right: confirm intake → move current into "past" group
   *  - left : open postpone/skip action sheet
   */
  private swipeOut(index: number, directionSign: number): void {
    const strip = this.medStrip.nativeElement;
    const cards = strip.querySelectorAll<HTMLElement>('.med-card');
    const card = cards[index];
    if (!card) {
      this.resetSwipeVisuals();
      return;
    }

    if (directionSign > 0) {
      // ===== CONFIRM (RIGHT SWIPE) =====
      // quick fade-out flash on the current card
      card.style.transition = 'opacity 0.2s ease';
      card.style.opacity = '0';

      setTimeout(() => {
        card.style.transition = '';
        card.style.opacity = '';

        this.completeMed(index);
        this.resetSwipeVisuals();
      }, 200);
    } else {
      // ===== LEFT SWIPE → SHOW ACTION SHEET =====
      card.style.transition =
        'transform 0.25s cubic-bezier(.4,0,.2,1), opacity 0.25s ease';
      card.style.transform = `translateX(${directionSign * 220}px)`;
      card.style.opacity = '0';

      setTimeout(() => {
        card.style.transition = '';
        card.style.transform = '';
        card.style.opacity = '';

        this.openActionSheet(index);
        this.resetSwipeVisuals();
      }, 250);
    }
  }

  // ===================== COMPLETE MED (CONFIRM OR SKIP) =====================

  private completeMed(index: number): void {
    const strip = this.medStrip.nativeElement;

    // Move current into past group:
    this.pastCount = Math.min(this.pastCount + 1, this.meds.length);

    // If there are still upcoming items, the next one becomes active.
    if (this.pastCount < this.meds.length) {
      this.activeIndex = this.pastCount;

      setTimeout(() => {
        if (this.allDone) return;
        this.centerCard(this.activeIndex);
        this.minScrollTop = strip.scrollTop;
        this.updateActiveCard();
      }, 0);
    } else {
      // ===== ALL DONE STATE =====
      this.allDone = true;

      setTimeout(() => {
        this.showAllDoneMessage = true;
      }, 220);

      setTimeout(() => {
        this.meds = [];
      }, 650);
    }
  }

  // ===================== ACTION SHEET (POSTPONE / SKIP) =====================

  private openActionSheet(index: number): void {
    this.actionIndex = index;
    this.selectedPostponeIndex = 0; // default 5 min

    // base time is the med's scheduled time (parsed from string)
    const med = this.meds[index];
    this.postponeBaseTime = this.parseMedTime(med.time);

    this.showActionSheet = true;
  }

  private closeActionSheet(): void {
    this.showActionSheet = false;
    this.actionIndex = null;
    this.postponeBaseTime = null;
  }

  get selectedPostponeMinutes(): number {
    return this.postponeOptions[this.selectedPostponeIndex];
  }

  increasePostpone(): void {
    if (this.selectedPostponeIndex < this.postponeOptions.length - 1) {
      this.selectedPostponeIndex++;
    }
  }

  decreasePostpone(): void {
    if (this.selectedPostponeIndex > 0) {
      this.selectedPostponeIndex--;
    }
  }

  confirmPostpone(): void {
    if (
      this.actionIndex === null ||
      this.postponeBaseTime === null
    ) {
      return;
    }

    const index = this.actionIndex;
    const minutes = this.selectedPostponeMinutes;

    // new time = scheduled med time + selected minutes
    const newTime = new Date(
      this.postponeBaseTime.getTime() + minutes * 60_000
    );
    const formatted = this.formatTime12h(newTime);

    if (this.meds[index]) {
      this.meds[index] = {
        ...this.meds[index],
        time: formatted
      };
    }

    this.closeActionSheet();

    setTimeout(() => {
      if (this.allDone) return;
      this.centerCard(index);
      this.updateActiveCard();
    }, 0);
  }

  skipDose(): void {
    if (this.actionIndex === null) return;
    const index = this.actionIndex;

    this.closeActionSheet();
    this.completeMed(index);
  }

  // ===================== TOUCH EVENTS =====================

  onTouchStart(event: TouchEvent, index: number): void {
    const t = event.touches[0];
    this.beginSwipe(t.clientX, t.clientY, index);
  }

  onTouchMove(event: TouchEvent, index: number): void {
    const t = event.touches[0];
    this.updateSwipe(t.clientX, t.clientY, index);
  }

  onTouchEnd(event: TouchEvent, index: number): void {
    const t = event.changedTouches[0];
    this.endSwipe(t.clientX, t.clientY, index);
  }

  // ===================== MOUSE / POINTER EVENTS =====================

  onPointerDown(event: PointerEvent, index: number): void {
    if (event.pointerType !== 'mouse') return;
    if (event.button !== 0) return;

    event.preventDefault();
    this.beginSwipe(event.clientX, event.clientY, index);
  }

  onPointerMove(event: PointerEvent, index: number): void {
    if (event.pointerType !== 'mouse') return;
    this.updateSwipe(event.clientX, event.clientY, index);
  }

  onPointerUp(event: PointerEvent, index: number): void {
    if (event.pointerType !== 'mouse') return;
    this.endSwipe(event.clientX, event.clientY, index);
  }

  // ===================== CENTERING & ACTIVE DETECTION =====================

  private centerCard(index: number): void {
    if (this.allDone) return;

    const strip = this.medStrip.nativeElement;
    const cards = strip.querySelectorAll<HTMLElement>('.med-card');
    const card = cards[index];
    if (!card) return;

    const cardCenter = card.offsetTop + card.offsetHeight / 2;
    // clamp so we never scroll above the first position
    const target = Math.max(0, cardCenter - strip.clientHeight / 2);

    strip.scrollTop = target;
  }

  /** choose which card is closest to the vertical center and mark it active */
  private updateActiveCard(): void {
    if (this.allDone) return;

    const strip = this.medStrip?.nativeElement;
    if (!strip) return;

    const cards = Array.from(
      strip.querySelectorAll<HTMLElement>('.med-card')
    );
    if (!cards.length) return;

    const stripCenter = strip.clientHeight / 2;

    let closestIndex = this.activeIndex;
    let closestDist = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const cardCenter =
        card.offsetTop + card.offsetHeight / 2 - strip.scrollTop;

      const dist = Math.abs(cardCenter - stripCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIndex = index;
      }
    });

    this.activeIndex = closestIndex;
  }

  // ===================== TIME HELPERS =====================

  /** Parse "hh:mm AM/PM" into a Date anchored to today */
  private parseMedTime(timeStr: string): Date {
    const now = new Date();
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) {
      return now;
    }

    let hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    const period = match[3].toUpperCase();

    if (period === 'PM' && hour !== 12) {
      hour += 12;
    } else if (period === 'AM' && hour === 12) {
      hour = 0;
    }

    const d = new Date(now);
    d.setHours(hour, minute, 0, 0);
    return d;
  }

  private formatTime12h(d: Date): string {
    let hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;
    if (hours === 0) hours = 12;

    const mm = minutes.toString().padStart(2, '0');
    const hh = hours.toString().padStart(2, '0');

    return `${hh}:${mm} ${ampm}`;
  }
}
