<?php

namespace Tests\Feature;

use App\Models\Movie;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class DiscoverTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.tmdb.token' => 'token-falso']);
    }

    // Crea una película local; $genres = null simula una importada antes de existir la columna
    private function movie(int $tmdbId, ?array $genres = null): Movie
    {
        return Movie::create([
            'tmdb_id' => $tmdbId,
            'title' => "Peli $tmdbId",
            'release_date' => '2000-01-01',
            'poster_path' => "p$tmdbId.jpg",
            'genre_ids' => $genres,
        ]);
    }

    // Respuesta simulada de TMDB con una lista de películas
    private function recs(array $items)
    {
        return Http::response(['results' => $items]);
    }

    // AÑADE AQUÍ fakeDiscoverByGenre()
    private function fakeDiscoverByGenre(array $byGenre): void
    {
        Http::fake(function ($request) use ($byGenre) {
            $url = $request->url();

            if (str_contains($url, '/genre/movie/list')) {
                return Http::response(['genres' => [
                    ['id' => 18, 'name' => 'Drama'],
                    ['id' => 35, 'name' => 'Comedia'],
                    ['id' => 28, 'name' => 'Acción'],
                ]]);
            }

            if (str_contains($url, '/discover/movie')) {
                parse_str(parse_url($url, PHP_URL_QUERY) ?? '', $q);

                $results = ($q['page'] ?? '1') === '1'
                    ? ($byGenre[$q['with_genres']] ?? [])
                    : [];

                return Http::response(['results' => $results]);
            }

            return Http::response([], 404);
        });
    }


    public function test_discover_endpoints_require_authentication(): void
    {
        foreach (['top-tmdb', 'recent-tmdb', 'top-app', 'for-you', 'by-genres'] as $path) {
            $this->getJson("/api/discover/$path")->assertUnauthorized();
        }
    }

    public function test_top_tmdb_returns_movies_in_common_shape(): void
    {
        Http::fake(function ($request) {
            parse_str(parse_url($request->url(), PHP_URL_QUERY) ?? '', $q);

            $results = ($q['page'] ?? '1') === '1'
                ? [
                    [
                        'id' => 238,
                        'title' => 'El padrino',
                        'release_date' => '1972-03-14',
                        'poster_path' => '/p.jpg',
                        'vote_average' => 8.69,
                    ],
                ]
                : [];

            return Http::response(['results' => $results]);
        });

        $this->actingAs(User::factory()->create())
            ->getJson('/api/discover/top-tmdb')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.tmdb_id', 238)
            ->assertJsonPath('data.0.poster_path', '/p.jpg')
            ->assertJsonPath('data.0.rating', 8.7);
    }

    public function test_top_app_orders_by_average_and_ignores_unrated(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $m1 = $this->movie(1);
        $m2 = $this->movie(2);
        $m3 = $this->movie(3);

        $a->movies()->attach($m1->id, ['rating' => 9]);
        $b->movies()->attach($m1->id, ['rating' => 7]);   // media 8
        $a->movies()->attach($m2->id, ['rating' => 10]);  // media 10
        $a->movies()->attach($m3->id, ['liked' => true]); // sin nota: no cuenta

        $response = $this->actingAs($a)->getJson('/api/discover/top-app');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.tmdb_id', 2)
            ->assertJsonPath('data.1.tmdb_id', 1);

        // se compara sin tipo: la media puede llegar como 8 o como 8.0
        $this->assertEquals(8, $response->json('data.1.rating'));
    }

    public function test_for_you_without_taste_data_does_not_call_tmdb(): void
    {
        Http::fake();
        $user = User::factory()->create();
        // solo "visto", sin like ni nota alta: no es semilla
        $user->movies()->attach($this->movie(30)->id, ['watched' => true]);

        $this->actingAs($user)
            ->getJson('/api/discover/for-you')
            ->assertOk()
            ->assertJsonPath('seeds', 0)
            ->assertJsonCount(0, 'data');

        Http::assertNothingSent();
    }

    public function test_for_you_excludes_library_and_returns_recommendations(): void
    {
        $user = User::factory()->create();

        $user->movies()->attach($this->movie(1)->id, ['liked' => true]);
        $user->movies()->attach($this->movie(2)->id, ['rating' => 9]);
        $user->movies()->attach($this->movie(30)->id, ['watched' => true]);

        Http::fake([
            'api.themoviedb.org/3/movie/1/recommendations*' => $this->recs([
                ['id' => 10, 'title' => 'A', 'vote_average' => 6],
                ['id' => 11, 'title' => 'B', 'vote_average' => 5],
                ['id' => 30, 'title' => 'Ya vista', 'vote_average' => 9],
            ]),
            'api.themoviedb.org/3/movie/2/recommendations*' => $this->recs([
                ['id' => 11, 'title' => 'B', 'vote_average' => 5],
                ['id' => 12, 'title' => 'C', 'vote_average' => 8],
            ]),
        ]);

        $response = $this->actingAs($user)
            ->getJson('/api/discover/for-you')
            ->assertOk()
            ->assertJsonPath('seeds', 2)
            ->assertJsonCount(3, 'data');

        // El orden es aleatorio: se comprueba el contenido.
        $ids = collect($response->json('data'))
            ->pluck('tmdb_id')
            ->sort()
            ->values()
            ->all();

        $this->assertSame([10, 11, 12], $ids);
    }

    public function test_for_you_only_picks_from_the_best_ranked_candidates(): void
    {
        $user = User::factory()->create();

        $user->movies()->attach($this->movie(1)->id, ['liked' => true]);

        // 31 candidatas; la 130 tiene la peor nota y queda fuera del grupo de las 30 mejores.
        $items = [];

        for ($i = 100; $i <= 130; $i++) {
            $items[] = [
                'id' => $i,
                'title' => "R$i",
                'vote_average' => $i === 130 ? 1 : 7,
            ];
        }

        Http::fake([
            'api.themoviedb.org/3/movie/1/recommendations*' => $this->recs($items),
        ]);

        $ids = collect(
            $this->actingAs($user)
                ->getJson('/api/discover/for-you')
                ->json('data')
        )
            ->pluck('tmdb_id')
            ->all();

        $this->assertCount(12, $ids);
        $this->assertNotContains(130, $ids);
    }


    public function test_for_you_ignores_other_users_taste(): void
    {
        Http::fake();
        $me = User::factory()->create();
        $other = User::factory()->create();
        $other->movies()->attach($this->movie(1)->id, ['liked' => true]);

        $this->actingAs($me)
            ->getJson('/api/discover/for-you')
            ->assertJsonPath('seeds', 0);

        Http::assertNothingSent();
    }

    public function test_for_you_skips_a_failing_seed(): void
    {
        $user = User::factory()->create();
        $user->movies()->attach($this->movie(1)->id, ['liked' => true]);
        $user->movies()->attach($this->movie(2)->id, ['liked' => true]);

        Http::fake([
            'api.themoviedb.org/3/movie/1/recommendations*' => Http::response([], 404),
            'api.themoviedb.org/3/movie/2/recommendations*' => $this->recs([
                ['id' => 12, 'title' => 'C', 'vote_average' => 8],
            ]),
        ]);

        $this->actingAs($user)
            ->getJson('/api/discover/for-you')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.tmdb_id', 12);
    }

    public function test_recent_tmdb_filters_by_date_and_votes(): void
    {
        Http::fake([
            'api.themoviedb.org/3/discover/movie*' => $this->recs([
                ['id' => 900, 'title' => 'Estreno', 'vote_average' => 8.1],
            ]),
        ]);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/discover/recent-tmdb')
            ->assertOk()
            ->assertJsonPath('data.0.tmdb_id', 900);

        Http::assertSent(function ($request) {
            $url = urldecode($request->url());
            return str_contains($url, 'sort_by=vote_average.desc')
                && str_contains($url, 'primary_release_date.gte=' . now()->subMonths(6)->toDateString())
                && str_contains($url, 'vote_count.gte=');
        });
    }

    public function test_by_genres_uses_top_three_genres_and_interleaves(): void
    {
        $user = User::factory()->create();

        // Géneros: 18 x3, 35 x2, 28 x1.
        $user->movies()->attach($this->movie(1, [18, 35])->id, ['watched' => true]);
        $user->movies()->attach($this->movie(2, [18])->id, ['watched' => true]);
        $user->movies()->attach($this->movie(3, [18, 28])->id, ['watched' => true]);
        $user->movies()->attach($this->movie(4, [35])->id, ['watched' => true]);

        // Pendiente: sus géneros no cuentan.
        $user->movies()->attach($this->movie(5, [99])->id, ['watchlisted' => true]);

        $this->fakeDiscoverByGenre([
            '18' => [
                ['id' => 1, 'title' => 'Ya vista'],
                ['id' => 101, 'title' => 'D1'],
                ['id' => 102, 'title' => 'D2'],
            ],
            '35' => [
                ['id' => 201, 'title' => 'C1'],
                ['id' => 202, 'title' => 'C2'],
            ],
            '28' => [
                ['id' => 301, 'title' => 'A1'],
                ['id' => 302, 'title' => 'A2'],
            ],
        ]);

        $response = $this->actingAs($user)
            ->getJson('/api/discover/by-genres')
            ->assertOk()
            ->assertJsonPath('genres.0.name', 'Drama')
            ->assertJsonPath('genres.1.name', 'Comedia')
            ->assertJsonPath('genres.2.name', 'Acción')
            ->assertJsonCount(6, 'data');

        $ids = collect($response->json('data'))
            ->pluck('tmdb_id')
            ->all();

        // Dentro de cada género el orden es aleatorio, pero se reparten por turnos.
        $this->assertContains($ids[0], [101, 102]);
        $this->assertContains($ids[1], [201, 202]);
        $this->assertContains($ids[2], [301, 302]);

        $this->assertNotContains(1, $ids);
        $this->assertCount(6, array_unique($ids));
    }

    public function test_by_genres_does_not_repeat_a_movie_shared_by_several_genres(): void
    {
        $user = User::factory()->create();

        $user->movies()->attach($this->movie(1, [18, 35])->id, ['watched' => true]);
        $user->movies()->attach($this->movie(2, [18, 35])->id, ['watched' => true]);

        $this->fakeDiscoverByGenre([
            '18' => [
                ['id' => 500, 'title' => 'Compartida'],
                ['id' => 101, 'title' => 'D1'],
            ],
            '35' => [
                ['id' => 500, 'title' => 'Compartida'],
                ['id' => 201, 'title' => 'C1'],
            ],
        ]);

        $response = $this->actingAs($user)
            ->getJson('/api/discover/by-genres')
            ->assertOk();

        $ids = collect($response->json('data'))
            ->pluck('tmdb_id')
            ->sort()
            ->values()
            ->all();

        $this->assertSame([101, 201, 500], $ids);
    }


    public function test_by_genres_without_watched_movies_does_not_call_tmdb(): void
    {
        Http::fake();
        $user = User::factory()->create();
        $user->movies()->attach($this->movie(1, [18])->id, ['watchlisted' => true]);

        $this->actingAs($user)
            ->getJson('/api/discover/by-genres')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonCount(0, 'genres');

        Http::assertNothingSent();
    }

    public function test_by_genres_backfills_missing_genre_ids(): void
    {
        $user = User::factory()->create();
        $old = $this->movie(50, null); // importada antes de existir la columna
        $user->movies()->attach($old->id, ['watched' => true]);

        Http::fake([
            'api.themoviedb.org/3/movie/50*' => Http::response([
                'id' => 50,
                'title' => 'Vieja',
                'genres' => [['id' => 28, 'name' => 'Acción']],
            ]),
            'api.themoviedb.org/3/genre/movie/list*' => Http::response(['genres' => [['id' => 28, 'name' => 'Acción']]]),
            'api.themoviedb.org/3/discover/movie*' => $this->recs([['id' => 301, 'title' => 'A1']]),
        ]);

        $this->actingAs($user)
            ->getJson('/api/discover/by-genres')
            ->assertOk()
            ->assertJsonPath('genres.0.id', 28)
            ->assertJsonPath('data.0.tmdb_id', 301);

        $this->assertSame([28], $old->fresh()->genre_ids);
    }

    public function test_importing_a_movie_stores_its_genre_ids(): void
    {
        Http::fake([
            'api.themoviedb.org/3/movie/603*' => Http::response([
                'id' => 603,
                'title' => 'Matrix',
                'release_date' => '1999-03-31',
                'poster_path' => '/m.jpg',
                'genres' => [['id' => 28, 'name' => 'Acción'], ['id' => 878, 'name' => 'Ciencia ficción']],
            ]),
        ]);

        $this->actingAs(User::factory()->create())
            ->patchJson('/api/movies/603/state', ['watched' => true])
            ->assertSuccessful();

        $this->assertSame([28, 878], Movie::where('tmdb_id', 603)->first()->genre_ids);
    }
}
