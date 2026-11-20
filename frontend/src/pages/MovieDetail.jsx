import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getMovie } from '../api/movies'
import MovieActions from '../components/MovieActions'
import AddToList from '../components/AddToList'

const POSTER = 'https://image.tmdb.org/t/p/w500'

export default function MovieDetail() {
    const { tmdbId } = useParams()
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        const abortContr = new AbortController()
        setLoading(true)
        setError(null)

        getMovie(tmdbId, abortContr.signal)
            .then(setData)
            .catch((err) => {
                if (err.name === 'AbortError') {
                    return
                }

                setError(err.status === 404 ? 'Película no encontrada' : err.message)
            })
            .finally(() => {
                if (!abortContr.signal.aborted) {
                    setLoading(false)
                }
            })
        return (() => abortContr.abort())

    }, [tmdbId])

    if (loading) {
        return (<p>Cargando ...</p>)
    }
    if (error) {
        return <p role="alert">{error}</p>
    }

    const { movie, users_rating: rating } = data
    const director = movie.credits?.crew?.find((p) => p.job === 'Director')
    const actors = movie.credits?.cast?.slice(0, 8) ?? []

    //actualizamos el rating medio cuando un user mete su valoracion
    const handleStateChange = (newState) => {
        setData((prev) => {
            if (!prev) {
                return prev
            }

            return {
                ...prev,
                users_rating: newState.users_rating ?? prev.users_rating
            }
        })
    }

    return (
        <article>
            {movie.poster_path && <img src={POSTER + movie.poster_path} alt={movie.title} />}

            <h1>{movie.title} ({movie.release_date?.slice(0, 4) ?? 's. f.'})</h1>
            {movie.tagline && <p><em>{movie.tagline}</em></p>}

            <p>
                {movie.runtime ? `${movie.runtime} min` : ''}
                {movie.genres?.length ? ' · ' + movie.genres.map((g) => g.name).join(', ') : ''}
            </p>
            {director && <p>Dirigida por {director.name}</p>}

            <p>{movie.overview || 'Sin sinopsis disponible.'}</p>

            <MovieActions
                tmdbId={tmdbId}
                onStateChange={handleStateChange}
            />

            <AddToList
                tmdbId={tmdbId}
            />

            <section>
                <h2>Valoraciones</h2>
                <p>
                    Usuarios de la app:{' '}
                    {rating.count > 0
                        ? `${rating.average} / 10 (${rating.count} ${rating.count === 1 ? 'voto' : 'votos'})`
                        : 'aún sin votos'}
                </p>
                <p>TMDB: {movie.vote_average ? movie.vote_average.toFixed(1) : '—'} / 10</p>
            </section>

            {actors.length > 0 && (
                <section>
                    <h2>Reparto</h2>
                    <ul>
                        {actors.map((a) => (
                            <li key={a.id}>{a.name}{a.character ? ` como ${a.character}` : ''}</li>
                        ))}
                    </ul>
                </section>
            )}
        </article>
    )
}