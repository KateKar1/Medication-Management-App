import mongoose from 'mongoose';

const ScheduledDoseSchema = new mongoose.Schema(
    {
        medicationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Medication',
            required: true
        },
        date: {
            type: String,
            required: true // YYYY-MM-DD
        },
        time: {
            type: String,
            required: true
        },
        status: {
            type: String,
            enum: ['pending', 'taken', 'missed', 'postponed'],
            default: 'pending'
        },
        takenAt: {
            type: Date
        }
    },
    { timestamps: true }
);

export const ScheduledDose = mongoose.model(
    'ScheduledDose',
    ScheduledDoseSchema
);
