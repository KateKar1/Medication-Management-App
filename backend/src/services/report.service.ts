import { ScheduledDose } from '../models/scheduled-dose.model';

/**
 * Weekly adherence report
 */
export async function getWeeklyReport(start: string, end: string) {

    const total = await ScheduledDose.countDocuments({
        date: { $gte: start, $lte: end },
        status: { $ne: 'postponed' }
    });

    const taken = await ScheduledDose.countDocuments({
        date: { $gte: start, $lte: end },
        status: 'taken'
    });

    const missed = await ScheduledDose.countDocuments({
        date: { $gte: start, $lte: end },
        status: 'missed'
    });

    const percentage =
        total === 0 ? 0 : Math.round((taken / total) * 100);

    return {
        total,
        taken,
        missed,
        percentage
    };
}
