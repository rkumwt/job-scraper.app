<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Location;
use App\Models\Skill;
use App\Models\Vacancy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VacancyController extends Controller
{
    private const SORTABLE = ['title', 'company_name', 'experience_min', 'salary_min', 'posted_at'];

    public function index(Request $request): JsonResponse
    {
        $sortBy = in_array($request->input('sort_by'), self::SORTABLE, true)
            ? $request->input('sort_by')
            : 'posted_at';

        $sortOrder = $request->input('sort_order') === 'asc' ? 'asc' : 'desc';

        $query = Vacancy::with(['locations', 'skills'])
            ->orderBy($sortBy, $sortOrder);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('company_name', 'like', "%{$search}%");
            });
        }

        if ($location = $request->input('location')) {
            $query->whereHas('locations', fn ($q) => $q->where('name', $location));
        }

        $skills = array_filter(array_merge(
            (array) $request->input('skills', []),
            (array) $request->input('skills[]', [])
        ));

        if ($skills) {
            $query->whereHas('skills', fn ($q) => $q->whereIn('name', $skills));
        }

        if ($expMin = $request->integer('exp_min')) {
            $query->where('experience_min', '>=', $expMin);
        }

        if ($expMax = $request->integer('exp_max')) {
            $query->where('experience_max', '<=', $expMax);
        }

        $vacancies = $query->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => $vacancies->items(),
            'total' => $vacancies->total(),
            'per_page' => $vacancies->perPage(),
            'current_page' => $vacancies->currentPage(),
            'last_page' => $vacancies->lastPage(),
        ]);
    }

    public function filters(): JsonResponse
    {
        return response()->json([
            'locations' => Location::orderBy('name')->pluck('name'),
            'skills' => Skill::orderBy('name')->pluck('name'),
        ]);
    }
}
