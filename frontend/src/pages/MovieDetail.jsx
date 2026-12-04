import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getMovie } from '../api/movies'
import MovieActions from '../components/MovieActions'
import AddToList from '../components/AddToList'
import { posterUrl } from '../utils/image'
import styles from './MovieDetail.module.css'
import LoadingSpinner from '../components/LoadingSpinner'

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

        return () => abortContr.abort()

    }, [tmdbId])

    if (loading) {
        return <LoadingSpinner />
    }
    if (error) {
        return <p role="alert">{error}</p>
    }

    const { movie, users_rating: rating } = data
    const director = movie.credits?.crew?.find((p) => p.job === 'Director')
    const actors = movie.credits?.cast?.slice(0, 8) ?? []

    // actualizamos el rating medio cuando un user mete su valoración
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
        <article className={styles.detail}>
            <div className={styles.detail__poster}>
                {movie.poster_path
                    ? <img src={posterUrl(movie.poster_path, 'w500')} alt={movie.title} />
                    : <span className="card__noimg">{movie.title}</span>
                }
            </div>

            <div className={styles.detail__info}>
                <h1>
                    {movie.title}{' '}
                    <span className={styles.detail__year}>
                        ({movie.release_date?.slice(0, 4) ?? 's. f.'})
                    </span>
                </h1>

                {movie.tagline && (
                    <p className={styles.detail__tagline}>{movie.tagline}</p>
                )}

                <p className={styles.detail__meta}>
                    {movie.runtime ? `${movie.runtime} min` : ''}
                    {movie.genres?.length ? ' · ' + movie.genres.map((g) => g.name).join(', ') : ''}
                    {director ? ` · Dirigida por ${director.name}` : ''}
                </p>

                <div className={styles.votes}>
                    <span className={styles.rating}>
                        Usuarios: <strong>{rating.count > 0 ? `${rating.average} / 10` : '—'}</strong>
                        {rating.count > 0 && ` (${rating.count})`}
                    </span>
                    <span className={styles.rating}>
                        TMDB: <strong>{movie.vote_average ? movie.vote_average.toFixed(1) : '—'} / 10</strong>
                    </span>
                </div>

                <p className={styles.detail__overview}>
                    {movie.overview || 'Sin sinopsis disponible.'}
                </p>

                <div className={styles.detail__actions}>
                    <MovieActions tmdbId={tmdbId} onStateChange={handleStateChange} />
                    <AddToList tmdbId={tmdbId} />
                </div>

                {actors.length > 0 && (
                    <section>
                        <h2>Reparto</h2>
                        <ul className={styles.tags}>
                            {actors.map((a) => (
                                <li key={a.id} title={a.character}>{a.name}</li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </article>
    )
}