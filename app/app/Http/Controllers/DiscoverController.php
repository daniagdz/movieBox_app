<?php

namespace App\Http\Controllers;

use App\Services\DiscoverService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// Endpoints de la portada. Todos van dentro del grupo auth:sanctum.
class DiscoverController extends Controller
{
    public function __construct(private DiscoverService $discover) {}

    public function topTmdb(): JsonResponse
    {
        return response()->json(['data' => $this->discover->topRatedTmdb()]);
    }

    public function recentTmdb(): JsonResponse
    {
        return response()->json(['data' => $this->discover->topRatedRecent()]);
    }

    public function topApp(): JsonResponse
    {
        return response()->json(['data' => $this->discover->topRatedInApp()]);
    }

    // En las dos siguientes el usuario sale de la sesión: el cliente no puede pedir las de otra persona
    public function forYou(Request $request): JsonResponse
    {
        return response()->json($this->discover->forUser($request->user()));
    }

    public function byGenres(Request $request): JsonResponse
    {
        return response()->json($this->discover->byTopGenres($request->user()));
    }
}