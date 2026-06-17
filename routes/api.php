<?php

use App\Http\Controllers\Api\VacancyController;
use App\Http\Controllers\FetchJobsController;
use Illuminate\Support\Facades\Route;


Route::get('/fetch-jobs', FetchJobsController::class);

Route::prefix('api')->group(function () {
    Route::get('/vacancies', [VacancyController::class, 'index']);
    Route::get('/vacancies/filters', [VacancyController::class, 'filters']);
});
