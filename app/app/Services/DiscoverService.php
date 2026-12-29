<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\DB;

class DiscoverService
{
    private const SEED_LIMIT = 5;          // películas "semilla" para forUser
    private const SEED_MIN_RATING = 7;     // nota (1-10) a partir de la cual cuenta como "gusta"
    private const RECENT_MONTHS = 6;                    // ventana de "últimos meses"
    private const GENRE_COUNT = 3;         // nº de géneros a usar
    private const GENRE_SAMPLE = 20;       // últimas películas vistas que se analizan
    private const GENRE_BACKFILL = 10;     // máx. de películas a completar con TMDB por petición

    public function __construct(private TmdbApiService $tmdb) {}


    private function seenIds(User $user): array
    {
        $seen = [];

        $movies = $user->movies()->pluck('movies.tmdb_id');

        foreach ($movies as $id) {
            $seen[$id] = true;
        }
        /*
        Generamos un array asociativo donde los identificadores de las 
        películas son las claves:
        [
            550 => true,
            680 => true,
            13 => true
        ]
        */

        return $seen;
    }

    private function mapTmdb(array $results, int $limit): array
    {
        $movies = [];

        foreach ($results as $movie) {
            if (!isset($movie['id']) || !isset($movie['title'])) {
                continue;
            }

            $movies[] = $this->fromTmdb($movie);

            if (count($movies) >= $limit) {
                break;
            }
        }
        return $movies;
    }

    private function fromTmdb(array $m): array
    {
        return ([
            'id' => $m['id'],
            'tmdb_id' => $m['id'],
            'title' => $m['title'],
            'release_date' => ($m['release_date'] ?? null) ?: null,
            'poster_path' => $m['poster_path'] ?? null,
            'rating' => isset($m['vote_average']) ? round((float) $m['vote_average'], 1) : null,
        ]);
    }

    private function posterUrl(?string $path): ?string
    {
        return $path ? 'https://image.tmdb.org/t/p/w500/' . ltrim($path, '/') : null;
    }


    private function byTopGenreIds(User $user): array
    {
        $recent = $user->movies()
            ->wherePivot('watched', true)
            ->orderByDesc('movie_user.updated_at')
            ->limit(self::GENRE_SAMPLE)
            ->get();

        $budget = self::GENRE_BACKFILL;
        $counts = [];

        foreach ($recent as $movie) {
            if ($movie->genre_ids === null && $budget > 0) {
                $budget--;
                try {
                    $data = $this->tmdb->getMovie($movie->tmdb_id);
                    $movie->update(['genre_ids' => collect($data['genres'] ?? [])->pluck('id')->all()]);
                } catch (RequestException | ConnectionException) {
                    continue;
                }
            }

            foreach ($movie->genre_ids ?? [] as $id) {
                $counts[$id] = ($counts[$id] ?? 0) + 1;
            }
        }

        arsort($counts);

        return (
            array_slice(array_keys($counts), 0, self::GENRE_COUNT)
        );
    }

    private function genreNames(): array
    {
        try {
            return collect($this->tmdb->getGenres()['genres'] ?? [])->pluck('name', 'id')->all();
        } catch (RequestException | ConnectionException) {
            return [];
        }
    }




    //====== FUNCIONES PUBLICAS ======

    private const TMDB_MIN_VOTES = 1000;
    private const TMDB_POOL_PAGES = 3;


    public function topRatedTmdb(int $limit = 12): array
    {
        $results = [];

        for ($page = 1; $page <= self::TMDB_POOL_PAGES; $page++) {
            $response = $this->tmdb->discoverMovies([
                'sort_by' => 'vote_average.desc',
                'vote_count.gte' => self::TMDB_MIN_VOTES,
                'page' => $page,
            ]);

            $results = array_merge($results, $response['results'] ?? []);
        }

        shuffle($results);

        return $this->mapTmdb($results, $limit);
    }

    public function topRatedRecent(int $limit = 12, int $months = self::RECENT_MONTHS): array
    {
        $results = $this->tmdb->discoverMovies([
            //parametros que espera la API de TMDB
            'sort_by' => 'vote_average.desc',
            'vote_count.gte' => 1000,
            'primary_release_date.gte' => now()->subMonths($months)->toDateString(),
            'primary_release_date.lte' => now()->toDateString(),

        ])['results'] ?? [];

        return $this->mapTmdb($results, $limit);
    }

    public function topRatedInApp(int $limit = 12, int $minVotes = 1): array
    {
        $rows = DB::table('movie_user')
            ->join('movies', 'movies.id', '=', 'movie_user.movie_id')
            ->whereNotNull('movie_user.rating')
            ->groupBy('movies.id', 'movies.tmdb_id', 'movies.title', 'movies.release_date', 'movies.poster_path')
            ->havingRaw('COUNT(movie_user.rating) >= ?', [$minVotes])
            ->selectRaw('movies.tmdb_id, movies.title, movies.release_date, movies.poster_path,
                         AVG(movie_user.rating) as average, COUNT(movie_user.rating) as votes')
            ->orderByDesc('average')
            ->orderByDesc('votes')
            ->limit($limit)
            ->get();

        return (
            $rows->map(fn($r) => [
                'id' => (int) $r->tmdb_id,
                'tmdb_id' => (int) $r->tmdb_id,
                'title' => $r->title,
                'release_date' => $r->release_date,
                'poster_url' => $this->posterUrl($r->poster_path),
                'rating' => round((float) $r->average, 1),
                'votes' => (int) $r->votes,

            ])->all()
        );
    }

    public function forUser(User $user, int $limit = 12): array
    {
        $seeds = $user->movies()
            ->where(function ($q) {
                $q->where('movie_user.liked', true)
                    ->orWhere('movie_user.rating', '>=', self::SEED_MIN_RATING);
            })
            ->orderByRaw('movie_user.rating IS NULL')
            ->orderByDesc('movie_user.rating')
            ->orderByDesc('movie_user.updated_at')
            ->limit(self::SEED_LIMIT)
            ->get(['movies.id', 'movies.tmdb_id']);

        if ($seeds->isEmpty()) {
            return ['data' => [], 'seeds' => 0];
        }

        $seen = $this->seenIds($user);

        $candidates = []; //para array asociativo
        foreach ($seeds as $seed) {
            try {
                $recommended = $this->tmdb->getRecommendations($seed->tmdb_id)['results'] ?? [];
            } catch (RequestException | ConnectionException) {
                continue;
            }

            foreach ($recommended as $m) {
                if (!isset($m['id'], $m['title']) || isset($seen[$m['id']])) {
                    continue;
                }

                /*
                '??=': asigna valor de la derecha si el de la izq es null o no existe
                */
                $candidates[$m['id']] ??= ['movie' => $m, 'count' => 0];
                $candidates[$m['id']]['count']++;
            }
        }

        $ranked = array_values($candidates);

        usort($ranked, function ($a, $b) {
            if ($a['count'] != $b['count']) {
                return $b['count'] - $a['count'];
            }

            $ratingA = $a['movie']['vote_average'] ?? 0;
            $ratingB = $b['movie']['vote_average'] ?? 0;

            return $ratingB <=> $ratingA;
        });

        // Nos quedamos con las 30 mejores candidatas
        $pool = array_slice($ranked, 0, 30);

        // Mezclamos las candidatas
        shuffle($pool);

        return [
            'data' => array_map(
                fn($c) => $this->fromTmdb($c['movie']),
                array_slice($pool, 0, $limit)
            ),
            'seeds' => $seeds->count(),
        ];
    }

    public function byTopGenres(User $user, int $limit = 12): array
    {
        $genreIds = $this->byTopGenreIds($user);

        if (!$genreIds) {
            return [
                'data' => [],
                'genres' => [],
            ];
        }

        $names = $this->genreNames();
        $seen = $this->seenIds($user);

        $perGenre = [];
        foreach ($genreIds as $genreId) {

            $results = [];

            try {
                for ($page = 1; $page <= self::TMDB_POOL_PAGES; $page++) {
                    $response = $this->tmdb->discoverMovies([
                        'with_genres' => $genreId,
                        'sort_by' => 'vote_average.desc',
                        'vote_count.gte' => 800,
                        'page' => $page,
                    ]);

                    $results = array_merge(
                        $results,
                        $response['results'] ?? []
                    );
                }
            } catch (RequestException | ConnectionException) {
                $results = [];
            }

            $genreMovies = array_values(array_filter(
                $results,
                fn($m) => isset($m['id'], $m['title']) && !isset($seen[$m['id']])
            ));

            shuffle($genreMovies);

            $perGenre[] = $genreMovies;
        }

        $data = [];
        $used = [];
        for ($i = 0; count($data) < $limit; $i++) {
            $anyLeft = false;
            foreach ($perGenre as $list) {
                if (!isset($list[$i])) {
                    continue;
                }
                $anyLeft = true;
                $m = $list[$i];
                if (isset($used[$m['id']])) {
                    continue; // una película puede salir en varios géneros
                }
                $used[$m['id']] = true;
                $data[] = $this->fromTmdb($m);
                if (count($data) >= $limit) {
                    break 2;
                }
            }
            if (!$anyLeft) {
                break;
            }
        }

        return [
            'data' => $data,
            'genres' => array_map(fn($id) => ['id' => $id, 'name' => $names[$id] ?? null], $genreIds),
        ];
    }

    private function topGenreIds(User $user): array
    {
        $recent = $user->movies()
            ->wherePivot('watched', true)
            ->orderByDesc('movie_user.updated_at')
            ->limit(self::GENRE_SAMPLE)
            ->get();

        $budget = self::GENRE_BACKFILL;
        $counts = [];

        foreach ($recent as $movie) {
            if ($movie->genre_ids === null && $budget > 0) {
                $budget--;
                try {
                    $data = $this->tmdb->getMovie($movie->tmdb_id);
                    $movie->update(['genre_ids' => collect($data['genres'] ?? [])->pluck('id')->all()]);
                } catch (RequestException | ConnectionException) {
                    continue;
                }
            }

            foreach ($movie->genre_ids ?? [] as $id) {
                $counts[$id] = ($counts[$id] ?? 0) + 1;
            }
        }

        arsort($counts);

        return array_slice(array_keys($counts), 0, self::GENRE_COUNT);
    }
}
