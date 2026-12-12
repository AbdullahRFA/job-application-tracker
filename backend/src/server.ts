import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { prisma } from './config/db';
import { env } from './config/env';
import authRoutes from './routes/authRoutes';
import applicationRoutes from './routes/applicationRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import adminRoutes from './routes/adminRoutes';
import reminderRoutes from './routes/reminderRoutes';
import shareRoutes from './routes/shareRoutes';
import govtJobRoutes from './routes/govtJobRoutes';
import universityJobRoutes from './routes/universityJobRoutes';
import bankJobRoutes from './routes/bankJobRoutes';
import ngoJobRoutes from './routes/ngoJobRoutes';
import corporateJobRoutes from './routes/corporateJobRoutes';
import defenseJobRoutes from './routes/defenseJobRoutes';
import healthcareJobRoutes from './routes/healthcareJobRoutes';
import rmgJobRoutes from './routes/rmgJobRoutes';
import autonomousJobRoutes from './routes/autonomousJobRoutes';
import mediaAviationJobRoutes from './routes/mediaAviationJobRoutes';
import researchAppRoutes from './routes/researchAppRoutes';
import candidateProfileRoutes from './routes/candidateProfileRoutes';
import cvRoutes from './routes/cvRoutes';
import jobDiscoveryRoutes from './routes/jobDiscoveryRoutes';
import jobMatchRoutes from './routes/jobMatchRoutes';
import coverLetterRoutes from './routes/coverLetterRoutes';
import savedJobRoutes from './routes/savedJobRoutes';
import circularAnalysisRoutes from './routes/circularAnalysisRoutes';
import { getJobSourcesStatus } from './controllers/jobDiscoveryController';
import { getJobSearchAnalytics, getJobSearchBundle } from './controllers/jobMatchController';
import { authenticate, optionalAuthenticate, requireVerifiedEmail } from './middlewares/authMiddleware';
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware';

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '4mb' }));
app.use(cookieParser());

// Health-check endpoint with live PostgreSQL connection check
app.get('/api/v1/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      message: 'Job Application Tracker API v1 is running smoothly.',
      database: 'Connected to Supabase PostgreSQL',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/applications', applicationRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/reminders', reminderRoutes);
app.use('/api/v1/shares', shareRoutes);
app.use('/api/v1/govt-jobs', govtJobRoutes);
app.use('/api/v1/university-jobs', universityJobRoutes);
app.use('/api/v1/bank-jobs', bankJobRoutes);
app.use('/api/v1/ngo-jobs', ngoJobRoutes);
app.use('/api/v1/corporate-jobs', corporateJobRoutes);
app.use('/api/v1/defense-jobs', defenseJobRoutes);
app.use('/api/v1/healthcare-jobs', healthcareJobRoutes);
app.use('/api/v1/rmg-jobs', rmgJobRoutes);
app.use('/api/v1/autonomous-jobs', autonomousJobRoutes);
app.use('/api/v1/media-aviation-jobs', mediaAviationJobRoutes);
app.use('/api/v1/research-apps', researchAppRoutes);
app.use('/api/v1/candidate-profile', candidateProfileRoutes);
app.use('/api/v1/cvs', cvRoutes);
app.use('/api/v1/discovered-jobs', jobDiscoveryRoutes);
app.get('/api/v1/job-sources/status', authenticate, requireVerifiedEmail, getJobSourcesStatus);
app.use('/api/v1/job-matches', jobMatchRoutes);
app.get('/api/v1/job-search/bundle', authenticate, requireVerifiedEmail, getJobSearchBundle);
app.get('/api/v1/job-search/analytics', authenticate, requireVerifiedEmail, getJobSearchAnalytics);
app.use('/api/v1/cover-letters', coverLetterRoutes);
app.use('/api/v1/saved-jobs', savedJobRoutes);
app.use('/api/v1/circular-analysis', circularAnalysisRoutes);

app.post('/api/v1/analytics/visit', optionalAuthenticate, async (req: Request, res: Response) => {
  try {
    const rawKey = typeof req.body?.visitorKey === 'string' ? req.body.visitorKey.trim().slice(0, 100) : '';
    const rawPath = typeof req.body?.path === 'string' ? req.body.path.trim().slice(0, 200) : '/';
    if (!rawKey) {
      res.status(400).json({ success: false, message: 'visitorKey is required' });
      return;
    }
    await prisma.siteVisit.create({
      data: {
        visitorKey: rawKey,
        userId: req.user?.id ?? null,
        path: rawPath || '/',
      },
    });
    res.status(201).json({ success: true });
  } catch {
    res.status(200).json({ success: false });
  }
});

app.use(notFoundHandler);
app.use(errorHandler);

if (env.NODE_ENV !== 'test') {
  prisma.$connect().catch(() => {});
}

if (require.main === module) {
  app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}/api/v1/health`);
  });
}
