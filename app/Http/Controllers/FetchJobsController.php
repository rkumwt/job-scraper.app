<?php

namespace App\Http\Controllers;

use App\Services\NaukriScraperService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FetchJobsController extends Controller
{
    public function __construct(private readonly NaukriScraperService $scraperService) {}

    /**
     * Call the Playwright scraper and persist fetched jobs.
     *
     * Query params:
     *   keyword            string   e.g. "full stack developer"
     *   ctcFilter[]        string   e.g. "10to15", "15to25"
     *   functionAreaIdGid  int      e.g. 5
     *   jobAge             int      days, e.g. 7
     *   page               int      page number
     */
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => ['nullable', 'string', 'max:100'],
            'keyword' => ['nullable', 'string', 'max:100'],
            'ctcFilter' => ['nullable', 'array'],
            'ctcFilter.*' => ['string'],
            'functionAreaIdGid' => ['nullable', 'integer'],
            'jobAge' => ['nullable', 'integer', 'min:1', 'max:30'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        try {
            $result = $this->scraperService->fetchAndSave($validated);

            return response()->json([
                'message' => "Fetched successfully. Saved: {$result['saved']}, Skipped (duplicates): {$result['skipped']}",
                'data' => $result,
            ]);
        } catch (\Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 502);
        }
    }
}
