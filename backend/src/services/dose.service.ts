import { ScheduledDose } from '../models/scheduled-dose.model';

/**
 * Get doses for a specific date
 * - pending + past time => missed
 * - postponed NEVER becomes missed automatically
 */


/**
 * Mark dose as taken
 */
export async function takeDose(doseId: string) {
    const dose = await ScheduledDose.findById(doseId);

    if (!dose || dose.status === 'taken') {
        return dose; // 🚫 prevent double take
    }

    dose.status = 'taken';
    dose.takenAt = new Date();

    await dose.save();
    return dose;
}

/**
 * Postpone dose by X minutes
 * - change time
 * - mark as POSTPONED
 */
// export async function getDosesByDate(date: string) {
//     const doses = await ScheduledDose.find({ date })
//         .populate('medicationId', 'name')
//         .sort({ time: 1 });
//
//     const now = new Date();
//
//     for (const dose of doses) {
//         const doseDateTime = new Date(`${dose.date}T${dose.time}`);
//
//         if (dose.status === 'pending' && doseDateTime < now) {
//             dose.status = 'missed';
//             await dose.save();
//         }
//     }
//
//     return doses.map(d => d.toObject());
// }

export async function postponeDose(doseId: string, minutes: number) {
    const dose = await ScheduledDose.findById(doseId);
    if (!dose) return dose;

    const now = new Date(); // 🇬🇷 ώρα Ελλάδας

    // 🔴 MISSED → ΤΩΡΑ + minutes
    if (dose.status === 'missed') {
        now.setSeconds(0, 0);
        now.setMinutes(now.getMinutes() + minutes);

        dose.date = getLocalDateString(now);
        dose.time = now.toTimeString().slice(0, 5);
        dose.status = 'pending';

        await dose.save();
        return dose;
    }

    // 🟢 PENDING / POSTPONED → ώρα dose + minutes
    if (dose.status === 'pending' || dose.status === 'postponed') {
        const doseDateTime = buildLocalDateTime(dose.date, dose.time);
        doseDateTime.setMinutes(doseDateTime.getMinutes() + minutes);
        doseDateTime.setSeconds(0, 0);

        dose.date = getLocalDateString(doseDateTime);
        dose.time = doseDateTime.toTimeString().slice(0, 5);
        dose.status = 'postponed';

        await dose.save();
        return dose;
    }

    return dose;
}


function buildLocalDateTime(date: string, time: string): Date {
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);

    return new Date(
        year,
        month - 1,
        day,
        hour,
        minute,
        0,
        0
    );
}

function getLocalDateString(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

export async function getDosesByDate(date: string) {
    const doses = await ScheduledDose.find({ date })
        .populate('medicationId', 'name')
        .sort({ time: 1 });

    const now = new Date(); // 🇬🇷 ώρα Ελλάδας
    const today = getLocalDateString(now);

    for (const dose of doses) {
        if (dose.status === 'taken') continue;
        if (dose.date !== today) continue;

        const doseDateTime = buildLocalDateTime(dose.date, dose.time);

        if (doseDateTime < now) {
            dose.status = 'missed';
            await dose.save();
        }
    }

    return doses.map(d => d.toObject());
}
