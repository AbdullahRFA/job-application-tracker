import { Router } from 'express';
import { dispatchReminders, sendTestReminderForMe } from '../controllers/reminderController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.get('/dispatch', dispatchReminders);
router.post('/dispatch', dispatchReminders);
router.post('/test-mine', authenticate, requireVerifiedEmail, sendTestReminderForMe);

export default router;
