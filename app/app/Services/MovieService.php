<?php

namespace App\Services;

use App\Models\Movie;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Collection;

/*
Clase encargada de sincronizar la BD con la API de TMDB

La idea: gestiona las peticiones comprobando si ya existe data en la BD, sino se hace
        petición a la API
*/

class MovieService
{

    public function __construct(private TmdbApiService $tmdb) {}


    public function getOrImportMovie(int $tmdbId): Movie
    {

        //petición a BD
        $movie = Movie::where('tmdb_id', $tmdbId)->first();

        if ($movie) {
            return $movie;
        }

        /*
        Si no hay esa pelicula en Bd se hace petición a la API, a través del getter del
            tmdbapiservice
        */
        $data = $this->tmdb->getMovie($tmdbId);

        //https://laravel-news.com/firstornew-firstorcreate-firstor-updateorcreate
        /*
         En el caso de peticiones simultáneas, para evitar errores con 'create', se usa 'firstOrCreate',
            que evalua si ya existe el elemento buscado, y si no, lo crea
         */
        return (
            Movie::firstOrCreate(
                ['tmdb_id' => $data['id']],
                [
                    'title' => $data['title'],
                    'release_date' => ($data['release_date'] ?? null) ?: null,
                    'poster_path' => $data['poster_path'] ?? null,
                    /*
                    collect(): crea 'colección' de Laravel para encadenar metodos de manipulacion de datos
                    pluck(): extrae la clave de cada elemento de la 'colección'
                    all(): convierte de nuevo a array de PHP
                    */
                    'genre_ids' => collect($data['genres'] ?? [])->pluck('id')->all(),

                ]
            )
        );
    }


    public function getUsersRating(int $tmdbId): array
    {
        $movie = Movie::where('tmdb_id', $tmdbId)->first();

        if (!$movie) {
            return (['average' => null, 'count' => 0]);
        }

        /*Constructor de Consultas 
            -> DB::table -> consultas directas y/o para no crear modelo de Eloquent

        */
        $stats = DB::table('movie_user')
            ->where('movie_id', $movie->id)
            ->whereNotNull('rating')
            ->selectRaw('AVG(rating) as average, COUNT(rating) as count')
            ->first();

        return [
            'average' => $stats->count > 0 ? round((float) $stats->average, 2) : null,
            'count' => (int) $stats->count,
        ];
    }

    /*
    Completa genre_ids en las películas que aún no los tienen (importadas antes de existir la
    columna). $budget limita las llamadas a TMDB por petición; el resto se completa en
    las siguientes. Cada película cuesta una única llamada en toda su vida.
    */
    public function fillMissingGenres(Collection $movies, int $budget = 10): void{
        foreach($movies as $movie){
            if($movie->genre_ids !== null){
                continue;
            }

            if($budget <= 0){
                break;
            }

            $budget--;

            try{
                $data = $this->tmdb->getMovie($movie->tmdb_id);
                $movie->update(['genre_ids' => collect($data['genres'] ?? [])->pluck('id')->all()]);
            
            }catch(RequestException | ConnectionException){

            }
        }
    }
}
