import { Request, Response, Router } from 'express';
import { createMedication } from '../../../services/medication.service';

const router = Router();

/**
 * POST /api/v1/medications
 */
router.post('/medications', async (req: Request, res: Response) => {
    try {
        const medication = await createMedication(req.body);
        res.status(201).json(medication);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to create medication' });
    }
});

export default router;
