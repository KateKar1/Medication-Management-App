import { Router, Request, Response } from 'express';
import { getWeeklyReport } from '../../../services/report.service';

const router = Router();

/**
 * GET /api/v1/reports/weekly?start=YYYY-MM-DD&end=YYYY-MM-DD
 */
router.get('/reports/weekly', async (req: Request, res: Response) => {
    try {
        const { start, end } = req.query as {
            start?: string;
            end?: string;
        };

        if (!start || !end) {
            return res
                .status(400)
                .json({ message: 'start and end are required' });
        }

        const report = await getWeeklyReport(start, end);
        return res.status(200).json(report);
    } catch (err) {
        console.error(err);
        return res
            .status(500)
            .json({ message: 'Failed to fetch weekly report' });
    }
});

export default router;
