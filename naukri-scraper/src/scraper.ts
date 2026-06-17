import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import type { Browser, Response as PlaywrightResponse } from 'playwright';
import type { ScrapeParams, ScrapeResult, NaukriApiResponse, NaukriJob, NormalisedJob } from './types';

chromium.use(StealthPlugin());

let browser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.isConnected()) {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
      ],
    });
  }
  return browser;
}

function buildNaukriUrl(params: ScrapeParams): string {
  // Resolve the path slug: explicit slug wins, else derive from keyword
  const slug =
    params.slug?.trim() ??
    (params.keyword ?? 'jobs-in-india')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-');

  // Page 1 → no suffix; page N → "-N"
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const pageSuffix = page > 1 ? `-${page}` : '';

  const base = `https://www.naukri.com/${slug}${pageSuffix}`;
  const query = new URLSearchParams();

  const ctcFilters = params.ctcFilter
    ? Array.isArray(params.ctcFilter)
      ? params.ctcFilter
      : [params.ctcFilter]
    : [];

  ctcFilters.forEach((f) => query.append('ctcFilter', f));
  if (params.functionAreaIdGid) query.set('functionAreaIdGid', params.functionAreaIdGid);
  if (params.jobAge) query.set('jobAge', params.jobAge);

  const qs = query.toString();
  return qs ? `${base}?${qs}` : base;
}

function normalise(job: NaukriJob): NormalisedJob {
  const placeholder = (type: string) =>
    job.placeholders?.find((p) => p.type === type)?.label ?? null;

  const locationLabel = placeholder('location') ?? '';
  const locations = locationLabel
    ? locationLabel
        .replace(/^(Hybrid|Remote|Work from Home)\s*[-–]\s*/i, '')
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  const skills = job.tagsAndSkills
    ? job.tagsAndSkills.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  return {
    jobId: job.jobId,
    title: job.title,
    companyName: job.companyName,
    jobUrl: `https://www.naukri.com${job.jdURL}`,
    description: job.jobDescription ?? '',
    experienceMin: job.minimumExperience ? parseInt(job.minimumExperience, 10) : null,
    experienceMax: job.maximumExperience ? parseInt(job.maximumExperience, 10) : null,
    experienceLabel: placeholder('experience'),
    salaryLabel: placeholder('salary'),
    salaryMin: job.salaryDetail?.minimumSalary ?? null,
    salaryMax: job.salaryDetail?.maximumSalary ?? null,
    locations,
    skills,
    postedAt: job.createdDate ? new Date(job.createdDate).toISOString() : null,
  };
}

export async function scrapeNaukri(params: ScrapeParams): Promise<ScrapeResult> {
  const b = await getBrowser();
  const context = await b.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1440, height: 900 },
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
  });

  const page = await context.newPage();

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  let capturedData: NaukriApiResponse | null = null;

  page.on('response', async (response: PlaywrightResponse) => {
    const url = response.url();
    if (/\/jobapi\/v\d+\/search\b/.test(url) && response.status() === 200) {
      try {
        const json = await response.json();
        console.log(`[intercept] ${url.split('?')[0]} — ${json.noOfJobs ?? '?'} total jobs`);
        capturedData = json as NaukriApiResponse;
      } catch {
        // not JSON — ignore
      }
    }
  });

  const url = buildNaukriUrl(params);
  console.log(`[scraper] Navigating to: ${url}`);

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 });
  } catch {
    // networkidle timeout is fine — check if we captured data anyway
  }

  if (!capturedData) {
    await page.waitForTimeout(3000);
  }

  await context.close();

  if (!capturedData) {
    throw new Error('No job data captured — Naukri may have changed its API or blocked the request.');
  }

  const data = capturedData as NaukriApiResponse;

  return {
    jobs: (data.jobDetails ?? []).map(normalise),
    total: data.noOfJobs ?? (data.jobDetails?.length ?? 0),
  };
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}
