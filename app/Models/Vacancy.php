<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Vacancy extends Model
{
    protected $fillable = [
        'external_id',
        'title',
        'company_name',
        'description',
        'experience_min',
        'experience_max',
        'salary_label',
        'salary_min',
        'salary_max',
        'job_url',
        'posted_at',
    ];

    protected function casts(): array
    {
        return [
            'experience_min' => 'integer',
            'experience_max' => 'integer',
            'salary_min' => 'integer',
            'salary_max' => 'integer',
            'posted_at' => 'datetime',
        ];
    }

    public function locations(): BelongsToMany
    {
        return $this->belongsToMany(Location::class);
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class);
    }
}
