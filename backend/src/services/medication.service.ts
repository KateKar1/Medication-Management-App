import { Medication } from '../models/medication.model';
import { ScheduledDose } from '../models/scheduled-dose.model';

function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export async function createMedication(data: {
    name: string;
    scheduleType: 'everyday' | 'custom';
    customDays?: number[];
    times: string[];
}) {

    // 🛑 Guards (πολύ σημαντικό)
    if (!data.times || !data.times.length) {
        throw new Error('Times are required');
    }

    if (data.scheduleType === 'custom' && (!data.customDays || !data.customDays.length)) {
        throw new Error('Custom days are required');
    }

    const medication = await Medication.create({
        name: data.name,
        scheduleType: data.scheduleType,
        customDays: data.customDays ?? [],
        times: data.times
    });

    const today = new Date();
    const daysAhead = 60;
    const doses: any[] = [];

    for (let i = 0; i < daysAhead; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);

        const weekday = date.getDay(); // 0–6
        const dateStr = formatLocalDate(date); // ✅ LOCAL

        const shouldAdd =
            data.scheduleType === 'everyday' ||
            (data.customDays?.includes(weekday) ?? false);

        if (!shouldAdd) continue;

        for (const time of data.times) {
            doses.push({
                medicationId: medication._id,
                date: dateStr,
                time,
                status: 'pending'
            });
        }
    }

    if (doses.length) {
        await ScheduledDose.insertMany(doses);
    }

    return medication;
}
