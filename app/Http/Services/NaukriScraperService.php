<?php

namespace App\Services;

use App\Models\Location;
use App\Models\Skill;
use App\Models\Vacancy;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class NaukriScraperService
{
    private const SCRAPER_URL = 'http://localhost:3001/scrape';

    /**
     * Call the Express/Playwright scraper, then persist unique jobs.
     *
     * @param  array<string, mixed>  $params
     * @return array{saved: int, skipped: int, total: int}
     */
    public function fetchAndSave(array $params): array
    {
        $response = Http::timeout(60)->get(self::SCRAPER_URL, array_filter([
            'slug' => $params['slug'] ?? null,
            'keyword' => $params['keyword'] ?? null,
            'ctcFilter' => $params['ctcFilter'] ?? null,
            'functionAreaIdGid' => $params['functionAreaIdGid'] ?? null,
            'jobAge' => $params['jobAge'] ?? null,
            'page' => $params['page'] ?? null,
        ]));

        if (! $response->successful()) {
            Log::error('Naukri scraper error', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new \RuntimeException($response->json('error') ?? "Scraper returned HTTP {$response->status()}");
        }

        $jobs = $response->json('jobs', []);
        $total = $response->json('total', 0);
        $saved = 0;
        $skipped = 0;

        foreach ($jobs as $job) {
            $externalId = (string) ($job['jobId'] ?? '');

            if (! $externalId || Vacancy::where('external_id', $externalId)->exists()) {
                $skipped++;
                continue;
            }

            $vacancy = Vacancy::create([
                'external_id' => $externalId,
                'title' => $job['title'] ?? 'N/A',
                'company_name' => $job['companyName'] ?? 'N/A',
                'description' => $job['description'] ?? null,
                'experience_min' => $job['experienceMin'] ?? null,
                'experience_max' => $job['experienceMax'] ?? null,
                'salary_label' => $job['salaryLabel'] ?? null,
                'salary_min' => $job['salaryMin'] ?? null,
                'salary_max' => $job['salaryMax'] ?? null,
                'job_url' => $job['jobUrl'] ?? '',
                'posted_at' => isset($job['postedAt']) ? Carbon::parse($job['postedAt']) : null,
            ]);

            $this->syncLocations($vacancy, $job['locations'] ?? []);
            $this->syncSkills($vacancy, $job['skills'] ?? []);

            $saved++;
        }

        return [
            'saved' => $saved,
            'skipped' => $skipped,
            'total' => $total,
        ];
    }

    /** @param  array<int, string>  $locations */
    private function syncLocations(Vacancy $vacancy, array $locations): void
    {
        $ids = collect($locations)
            ->map(fn (string $s) => trim($s))
            ->filter()
            ->map(fn (string $name) => Location::firstOrCreate(['name' => $name])->id)
            ->all();

        $vacancy->locations()->sync($ids);
    }

    /** @param  array<int, string>  $skills */
    private function syncSkills(Vacancy $vacancy, array $skills): void
    {
        $ids = collect($skills)
            ->map(fn (string $s) => trim($s))
            ->filter()
            ->map(fn (string $name) => Skill::firstOrCreate(['name' => $name])->id)
            ->all();

        $vacancy->skills()->sync($ids);
    }
}
