import * as express from 'express';

import doseController from './dose/dose.controller';
import medicationController from './medication/medication.controller';
import reportRoutes from './reports/report.controller';
import { TaskController } from './task/task.controller';
import { sofiaChat } from './sofia.controller';

const apiV1Router = express.Router();

apiV1Router.use(doseController);

apiV1Router.use(medicationController);

apiV1Router.use(reportRoutes);

apiV1Router.use(
    '/tasks',
    new TaskController().applyRoutes()
);

apiV1Router.post('/sofia-chat', sofiaChat);

export { apiV1Router };
