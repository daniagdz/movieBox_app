<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Services\StatsService;

class StatsController extends Controller
{
    public function __construct(private StatsService $stats) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->stats->forUser($request->user()));
    }
}
