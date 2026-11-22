import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import useMovieSearch from '../hooks/useMovieSearch'
import MovieCard from '../components/MovieCard'
import { posterUrl } from '../utils/image'

const POSTER = 'https://image.tmdb.org/t/p/w300'

export default function Search() {

    const [params] = useSearchParams()
    const q = params.get('q') ?? ''
    const { results, loading, error } = useMovieSearch(q)


    return (
        <>
            <h1>{q ? `Resultados para "${q}"` : 'Buscar películas'}</h1>

            {q.trim().length < 2 && <p>Escribe al menos 2 caracteres en el buscador.</p>}
            {loading && <p>Buscando...</p>}
            {error && <p role="alert">{error}</p>}
            {results && results.length === 0 && <p>Sin resultados.</p>}

            <div className='gridList'>
                {results?.map((m) => (
                    <MovieCard key={m.id} tmdbId={m.id} title={m.title}
                        year={m.release_Date?.slice(0, 4)} poster={posterUrl(m.poster_path)}
                    />
                ))}
            </div>
        </>
    )
} 