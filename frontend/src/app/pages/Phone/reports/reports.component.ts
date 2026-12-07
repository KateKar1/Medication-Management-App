import { Component, OnInit } from '@angular/core';
import { TodayService } from '../../../services/today.service';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.scss']
})
export class ReportsComponent implements OnInit {

  currentView: 'daily' | 'weekly' | 'monthly' = 'daily';

  adherencePercent = 0;
  adherenceText = '';

  dailyDoses: {
    medicationName: string;
    time: string;
    status: string;
  }[] = [];

  hasTakenToday = false;
  hasMissedToday = false;
  hasPostponedToday = false;

  constructor(private todayService: TodayService) {}

  ngOnInit(): void {
    this.loadTodayReport();
  }

  switchView(view: 'daily' | 'weekly' | 'monthly') {
    this.currentView = view;
  }

  private loadTodayReport(): void {
    const today = new Date().toISOString().split('T')[0];

    this.todayService.getDoses(today).subscribe((doses: any[]) => {

      const mapped = doses.map(d => ({
        medicationName: d.medicationId?.name ?? 'Unknown',
        time: d.time,
        status: d.status
      }));

      const postponedMap = new Map<string, any>();

      mapped
        .filter(d => d.status === 'postponed')
        .forEach(d => {
          const key = d.medicationName;

          if (
            !postponedMap.has(key) ||
            d.time > postponedMap.get(key).time
          ) {
            postponedMap.set(key, d);
          }
        });

      const latestPostponed = Array.from(postponedMap.values());

      const taken = mapped.filter(d => d.status === 'taken');
      const missed = mapped.filter(d => d.status === 'missed');

      this.dailyDoses = [
        ...taken,
        ...latestPostponed,
        ...missed
      ];

      const countable = mapped.filter(d => d.status !== 'postponed');
      const takenCount = countable.filter(d => d.status === 'taken').length;
      const totalCount = countable.length;

      this.adherencePercent =
        totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;

      this.hasTakenToday = taken.length > 0;
      this.hasMissedToday = missed.length > 0;
      this.hasPostponedToday = latestPostponed.length > 0;
    });
  }
}
