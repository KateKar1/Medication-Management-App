import { Router, Request, Response } from 'express';
import {
    getDosesByDate,
    takeDose,
    postponeDose
} from '../../../services/dose.service';

const router = Router();

/**
 * GET /api/v1/doses?date=YYYY-MM-DD
 * Φέρνει τα doses μιας μέρας
 */
router.get('/doses', async (req: Request, res: Response) => {
    try {
        const date = req.query.date as string;

        if (!date) {
            return res.status(400).json({ message: 'date is required' });
        }

        const doses = await getDosesByDate(date);
        return res.status(200).json(doses);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to fetch doses' });
    }
});

/**
 * POST /api/v1/doses/:id/take
 * Μαρκάρει dose ως taken
 */
router.post('/doses/:id/take', async (req: Request, res: Response) => {
    try {
        const dose = await takeDose(req.params.id);

        if (!dose) {
            return res.status(404).json({ message: 'Dose not found' });
        }

        return res.status(200).json(dose);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to take dose' });
    }
});

/**
 * POST /api/v1/doses/:id/postpone
 * Κάνει postpone το dose
 */
router.post('/doses/:id/postpone', async (req: Request, res: Response) => {
    try {
        // default postpone 15 λεπτά αν δεν σταλεί σωστά
        const minutes = Number(req.body.minutes) || 15;

        const dose = await postponeDose(req.params.id, minutes);

        if (!dose) {
            return res.status(404).json({ message: 'Dose not found' });
        }

        return res.status(200).json(dose);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to postpone dose' });
    }
});

export default router;
