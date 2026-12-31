<?php

namespace Tests\Feature;

use App\Models\Movie;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class StatsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.tmdb.token' => 'token-falso']);
    }

    // $genres = [] -> sin géneros pero ya consultados; null -> pendientes de consultar a TMDB
    private function movie(int $tmdbId, ?array $genres = [], string $date = '2000-01-01'): Movie
    {
        return Movie::create([
            'tmdb_id' => $tmdbId,
            'title' => "Peli $tmdbId",
            'release_date' => $date,
            'poster_path' => "p$tmdbId.jpg",
            'genre_ids' => $genres,
        ]);
    }

    private function genreList()
    {
        return Http::response(['genres' => [
            ['id' => 18, 'name' => 'Drama'],
            ['id' => 35, 'name' => 'Comedia'],
            ['id' => 28, 'name' => 'Acción'],
        ]]);
    }

    public function test_stats_requires_authentication(): void
    {
        $this->getJson('/api/stats')->assertUnauthorized();
    }

    public function test_new_user_gets_empty_stats_without_calling_tmdb(): void
    {
        Http::fake();

        $this->actingAs(User::factory()->create())
            ->getJson('/api/stats')
            ->assertOk()
            ->assertJsonPath('totals.watched', 0)
            ->assertJsonPath('totals.rated', 0)
            ->assertJsonPath('totals.lists', 0)
            ->assertJsonPath('rating.average', null)
            ->assertJsonCount(10, 'rating.distribution')
            ->assertJsonCount(0, 'genres')
            ->assertJsonCount(0, 'decades');

        Http::assertNothingSent();
    }

    public function test_totals_average_and_distribution(): void
    {
        Http::fake();
        $user = User::factory()->create();
        $user->movies()->attach($this->movie(1)->id, ['watched' => true, 'liked' => true, 'rating' => 9]);
        $user->movies()->attach($this->movie(2)->id, ['watched' => true, 'rating' => 7]);
        $user->movies()->attach($this->movie(3)->id, ['watchlisted' => true]);
        $user->movieLists()->create(['name' => 'Mi lista']);

        $response = $this->actingAs($user)->getJson('/api/stats');

        $response->assertOk()
            ->assertJsonPath('totals.watched', 2)
            ->assertJsonPath('totals.watchlisted', 1)
            ->assertJsonPath('totals.liked', 1)
            ->assertJsonPath('totals.rated', 2)
            ->assertJsonPath('totals.lists', 1)
            ->assertJsonPath('rating.distribution.0.count', 0) // nota 1
            ->assertJsonPath('rating.distribution.6.rating', 7)
            ->assertJsonPath('rating.distribution.6.count', 1)
            ->assertJsonPath('rating.distribution.8.rating', 9)
            ->assertJsonPath('rating.distribution.8.count', 1);

        // se compara sin tipo: la media puede llegar como 8 o como 8.0
        $this->assertEquals(8, $response->json('rating.average'));
    }

    public function test_top_genres_and_decades_only_count_watched_movies(): void
    {
        $user = User::factory()->create();
        // géneros vistos: 18 x3, 35 x2, 28 x1
        $user->movies()->attach($this->movie(1, [18, 35], '1994-01-01')->id, ['watched' => true]);
        $user->movies()->attach($this->movie(2, [18], '1999-05-05')->id, ['watched' => true]);
        $user->movies()->attach($this->movie(3, [18, 28], '2010-03-03')->id, ['watched' => true]);
        $user->movies()->attach($this->movie(4, [35], '2012-07-07')->id, ['watched' => true]);
        // pendiente: no debe contar
        $user->movies()->attach($this->movie(5, [99], '1960-01-01')->id, ['watchlisted' => true]);

        Http::fake(['api.themoviedb.org/3/genre/movie/list*' => $this->genreList()]);

        $this->actingAs($user)
            ->getJson('/api/stats')
            ->assertOk()
            ->assertJsonCount(3, 'genres')
            ->assertJsonPath('genres.0.id', 18)
            ->assertJsonPath('genres.0.name', 'Drama')
            ->assertJsonPath('genres.0.count', 3)
            ->assertJsonPath('genres.1.id', 35)
            ->assertJsonPath('genres.1.count', 2)
            ->assertJsonPath('genres.2.id', 28)
            ->assertJsonPath('genres.2.count', 1)
            ->assertJsonPath('genres_pending', 0)
            ->assertJsonCount(2, 'decades')
            ->assertJsonPath('decades.0.decade', 1990)
            ->assertJsonPath('decades.0.count', 2)
            ->assertJsonPath('decades.1.decade', 2010)
            ->assertJsonPath('decades.1.count', 2);
    }

    public function test_missing_genre_ids_are_backfilled(): void
    {
        $user = User::factory()->create();
        $old = $this->movie(50, null, '1985-06-01'); // importada antes de existir la columna
        $user->movies()->attach($old->id, ['watched' => true]);

        Http::fake([
            'api.themoviedb.org/3/movie/50*' => Http::response([
                'id' => 50, 'title' => 'Vieja', 'genres' => [['id' => 28, 'name' => 'Acción']],
            ]),
            'api.themoviedb.org/3/genre/movie/list*' => $this->genreList(),
        ]);

        $this->actingAs($user)
            ->getJson('/api/stats')
            ->assertOk()
            ->assertJsonPath('genres.0.id', 28)
            ->assertJsonPath('genres_pending', 0);

        $this->assertSame([28], $old->fresh()->genre_ids);
    }

    public function test_tmdb_failure_does_not_break_stats(): void
    {
        $user = User::factory()->create();
        $user->movies()->attach($this->movie(50, null)->id, ['watched' => true]);

        Http::fake(['*' => Http::response([], 500)]);

        $this->actingAs($user)
            ->getJson('/api/stats')
            ->assertOk()
            ->assertJsonPath('totals.watched', 1)
            ->assertJsonCount(0, 'genres')
            ->assertJsonPath('genres_pending', 1);
    }

    public function test_stats_ignore_other_users_data(): void
    {
        Http::fake();
        $me = User::factory()->create();
        $other = User::factory()->create();
        $other->movies()->attach($this->movie(1)->id, ['watched' => true, 'rating' => 10]);
        $other->movieLists()->create(['name' => 'Ajena']);

        $this->actingAs($me)
            ->getJson('/api/stats')
            ->assertOk()
            ->assertJsonPath('totals.watched', 0)
            ->assertJsonPath('totals.rated', 0)
            ->assertJsonPath('totals.lists', 0)
            ->assertJsonPath('rating.average', null);
    }
}