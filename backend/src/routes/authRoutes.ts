import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  deleteAccount,
  exportPersonalData,
  forgotPassword,
  getMe,
  googleLogin,
  login,
  logout,
  refresh,
  register,
  resendVerification,
  resetPassword,
  updateMe,
  uploadAvatar,
  verifyEmail,
} from '../controllers/authController';
import { authenticate } from '../middlewares/authMiddleware';

const router = Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

router.post('/register', authRateLimiter, register);
router.post('/verify-email', verifyEmail);
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', authRateLimiter, resendVerification);
router.post('/login', authRateLimiter, login);
router.post('/google', authRateLimiter, googleLogin);
router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.post('/forgot-password', authRateLimiter, forgotPassword);
router.post('/reset-password', authRateLimiter, resetPassword);

router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, updateMe);
router.post('/me/avatar', authenticate, uploadAvatar);
router.get('/me/export', authenticate, exportPersonalData);
router.delete('/me', authenticate, deleteAccount);

export default router;
