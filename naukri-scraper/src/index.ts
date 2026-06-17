import express, { Request, Response, NextFunction } from 'express';
import { scrapeNaukri, closeBrowser } from './scraper';
import type { ScrapeParams } from './types';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(express.json());

/**
 * GET /scrape
 *
 * Query params:
 *   keyword            string   e.g. "full stack developer"
 *   ctcFilter[]        string   e.g. "10to15", "15to25"
 *   functionAreaIdGid  number   e.g. 5
 *   jobAge             number   days, e.g. 7
 *   page               number   default 1
 */
app.get('/scrape', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const params: ScrapeParams = {
      slug: req.query.slug as string | undefined,
      keyword: req.query.keyword as string | undefined,
      ctcFilter: req.query.ctcFilter as string | string[] | undefined,
      functionAreaIdGid: req.query.functionAreaIdGid as string | undefined,
      jobAge: req.query.jobAge as string | undefined,
      page: req.query.page as string | undefined,
    };

    console.log('[/scrape] params:', params);

    const result = await scrapeNaukri(params);

    res.json({
      success: true,
      total: result.total,
      count: result.jobs.length,
      jobs: result.jobs,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Express 5 error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[error]', err.message);
  res.status(500).json({ success: false, error: err.message });
});

const server = app.listen(PORT, () => {
  console.log(`Naukri scraper running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down...');
  await closeBrowser();
  server.close(() => process.exit(0));
});

process.on('SIGINT', async () => {
  console.log('Shutting down...');
  await closeBrowser();
  server.close(() => process.exit(0));
});
