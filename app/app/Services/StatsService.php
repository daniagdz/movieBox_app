<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;

class StatsService
{

    private const TOP_GENRES = 5;
    private const GENRE_BACKFILL = 15; // máx. de películas a completar con TMDB por petición

    public function __construct(private TmdbApiService $tmdb, private MovieService $movies)
    {
        //
    }

    public function forUser(User $user): array
    {

        $watched = $user->movies()->wherePivot('watched', true)->get();
        $this->movies->fillMissingGenres($watched, self::GENRE_BACKFILL);

        $ratings = $user->movies()->wherePivotNotNull('rating')->pluck('movie_user.rating');

        return [
            'number_since' => $user->created_at?->toDateString(),

            'totals' => [
                'watched' => $watched->count(),
                'watchlisted' => $user->movies()->wherePivot('watchlisted', true)->count(),
                'liked' => $user->movies()->wherePivot('liked', true)->count(),
                'rated' => $ratings->count(),
                'lists' => $user->movieLists()->count(),
            ],

            'rating' => [
                'average' => $ratings->isEmpty() ? null : round((float) $ratings->avg(), 1),
                'distribution' => $this->distribution($ratings),
            ],

            'genres' => $this->topGenres($watched),

            'genres_pending' => $watched->whereNull('genre_ids')->count(),

            'decades' => $this->decades($watched),
        ];
    }


    private function distribution($ratings): array
    {
        //cuenta cuántas veces aparece cada nota
        //'countBy()': cuanta la aparición de cada valor en la colección '$ratings'
        $counts = $ratings->countBy();

        return collect(range(1, 10))
        //'$n' es cada número de la colección, que va de 1 a 10
            ->map((fn(int $n) => [
                'rating' => $n,
                'count' => $counts[$n] ?? 0
            ]))
            ->all();
    }

    private function topGenres($watched): array
    {
        $counts = [];
        foreach ($watched as $movie) {
            foreach ($movie->genre_ids ?? [] as $id) {
                $counts[$id] = ($counts[$id] ?? 0) + 1;
            }
        }

        if (!$counts) {
            return [];
        }

        arsort($counts);
        $names = $this->genreNames();

        $result = [];
        foreach (array_slice($counts, 0, self::TOP_GENRES, true) as $id => $count) {
            $result[] = ['id' => $id, 'name' => $names[$id] ?? null, 'count' => $count];
        }

        return $result;
    }


    // Películas vistas por década de estreno: 1990, 2000, 2010...
    private function decades($watched): array
    {
        return $watched->pluck('release_date')
            ->filter()
            ->map(fn($date) => intdiv($date->year, 10) * 10)
            ->countBy()
            ->sortKeys()
            ->map(fn($count, $decade) => ['decade' => $decade, 'count' => $count])
            ->values()
            ->all();
    }

    // [id => nombre]. Si TMDB falla, los géneros salen sin nombre
    private function genreNames(): array
    {
        try {
            return collect($this->tmdb->getGenres()['genres'] ?? [])->pluck('name', 'id')->all();
        } catch (RequestException | ConnectionException) {
            return [];
        }
    }
}
