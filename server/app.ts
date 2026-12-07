import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createAuthService } from './authService.ts';
import type { AuthServiceOptions } from './authService.ts';
import { createLeadsService } from './leadsService.ts';
import { createDatabase } from './db.ts';
import type { AppDatabase } from './db.ts';
import { hasLiveEmailConfig, sendOtpEmail } from './mailer.ts';

export interface CreateApiAppOptions extends Partial<AuthServiceOptions> {
  isProduction?: boolean;
  isLiveEmailConfigured?: () => boolean;
}

export function createApiApp(options: CreateApiAppOptions = {}) {
  const isProduction = options.isProduction ?? process.env.NODE_ENV === 'production';
  const checkLiveEmail = options.isLiveEmailConfigured ?? hasLiveEmailConfig;
  const db: AppDatabase = options.db ?? createDatabase(options.dbPath);

  const authService = createAuthService({
    db,
    now: options.now,
    sessionSecret: options.sessionSecret ?? process.env.SESSION_SECRET,
    generateOtp: options.generateOtp,
    mailer: options.mailer ?? sendOtpEmail,
  });
  const leadsService = createLeadsService({ db, now: options.now });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/auth/config-status', (_req: Request, res: Response) => {
    res.json({ emailConfigured: checkLiveEmail() });
  });

  app.post('/api/auth/send-otp', async (req: Request, res: Response) => {
    const result = await authService.requestOtp(req.body ?? {}, req.ip || 'unknown');
    if (result.status === 503 && isProduction) {
      const { detail: _omitted, ...safeBody } = result.body;
      return res.status(503).json(safeBody);
    }
    return res.status(result.status).json(result.body);
  });

  app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
    const result = authService.verifyOtp(req.body ?? {}, req.ip || 'unknown');
    return res.status(result.status).json(result.body);
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const result = authService.getSession(req.headers.authorization);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/auth/signout', (req: Request, res: Response) => {
    const result = authService.signOut(req.headers.authorization);
    return res.status(result.status).json(result.body);
  });

  app.post('/api/contact', (req: Request, res: Response) => {
    try {
      const result = leadsService.submitContact(req.body ?? {}, req.ip || 'unknown');
      return res.status(result.status).json(result.body);
    } catch {
      return res.status(500).json({ error: 'Could not save inquiry right now. Please try again.' });
    }
  });

  app.post('/api/demo', (req: Request, res: Response) => {
    try {
      const session = authService.getSession(req.headers.authorization);
      const authenticatedEmail =
        session.status === 200 ? session.body.user.email : undefined;
      const result = leadsService.submitDemo(
        req.body ?? {},
        req.ip || 'unknown',
        authenticatedEmail
      );
      return res.status(result.status).json(result.body);
    } catch {
      return res.status(500).json({ error: 'Could not save demo request right now. Please try again.' });
    }
  });

  app.get('/api/demo', (req: Request, res: Response) => {
    const session = authService.getSession(req.headers.authorization);
    if (session.status !== 200) {
      return res.status(session.status).json(session.body);
    }
    const demoRequests = leadsService.listDemoRequests(session.body.user.email);
    return res.json({ ok: true, demoRequests });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) {
      return next(err);
    }
    const statusErr = err as { type?: string; status?: number };
    if (statusErr?.type === 'entity.too.large' || statusErr?.status === 413) {
      return res.status(413).json({ error: 'Request payload too large.' });
    }
    if (err instanceof SyntaxError || statusErr?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
