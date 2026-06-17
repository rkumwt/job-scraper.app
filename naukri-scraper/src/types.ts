export interface ScrapeParams {
  slug?: string;        // full path slug, e.g. "jobs-in-india", "full-stack-developer-jobs"
  keyword?: string;     // fallback: converted to slug automatically
  ctcFilter?: string | string[];
  functionAreaIdGid?: string;
  jobAge?: string;
  page?: string;        // page number; page 1 = no suffix, page 2 = "-2", page 3 = "-3"
}

interface Placeholder {
  type: 'experience' | 'salary' | 'location' | string;
  label: string;
}

interface SalaryDetail {
  minimumSalary?: number;
  maximumSalary?: number;
  currency?: string;
  hideSalary?: boolean;
}

export interface NaukriJob {
  jobId: string;
  title: string;
  companyName: string;
  jdURL: string;
  jobDescription?: string;
  tagsAndSkills?: string;
  createdDate?: number;
  minimumExperience?: string;
  maximumExperience?: string;
  salaryDetail?: SalaryDetail;
  placeholders?: Placeholder[];
}

export interface NaukriApiResponse {
  jobDetails?: NaukriJob[];
  noOfJobs?: number;
}

export interface NormalisedJob {
  jobId: string;
  title: string;
  companyName: string;
  jobUrl: string;
  description: string;
  experienceMin: number | null;
  experienceMax: number | null;
  experienceLabel: string | null;
  salaryLabel: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  locations: string[];
  skills: string[];
  postedAt: string | null;
}

export interface ScrapeResult {
  jobs: NormalisedJob[];
  total: number;
}
