import mongoose from 'mongoose';

const MedicationSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        scheduleType: {
            type: String,
            enum: ['everyday', 'custom'],
            required: true
        },
        customDays: {
            type: [Number],
            default: []
        },
        times: {
            type: [String],
            required: true
        }
    },
    { timestamps: true }
);

export const Medication = mongoose.model(
    'Medication',
    MedicationSchema
);
