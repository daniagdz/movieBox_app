import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getLibrary } from '../api/movies'
import MovieCard from '../components/MovieCard'
import styles from './Library.module.css'
import LoadingSpinner from '../components/LoadingSpinner'


const TABS = [
    { key: 'watched', label: 'Vistas' },
    { key: 'liked', label: 'Me gusta' },
    { key: 'watchlisted', label: 'Pendientes' },
    { key: 'rated', label: 'Puntuadas' },
]

export default function Library() {
    const [params, setParams] = useSearchParams()
    const myState = TABS.some((t) => t.key === params.get('state')) ? params.get('state') : 'watched'
    const page = Number(params.get('page')) || 1

    const [items, setItems] = useState([])
    const [lastPage, setLastPage] = useState(1)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        const abortContr = new AbortController()
        setLoading(true)
        setError(null)

        getLibrary(myState, page, abortContr.signal)
            .then((res) => {
                setItems(res.data)
                setLastPage(res.meta.last_page)
            })
            .catch((err) => {
                if (err.name !== 'AbortError') {
                    setError(err.message)
                }
            })
            .finally(() => {
                if (!abortContr.signal.aborted) {
                    setLoading(false)
                }
            })

        return () => abortContr.abort()

    }, [myState, page])


    const goTo = (newState, newPage = 1) => setParams({ state: newState, page: newPage })

    return (
        <>
            <h1>Mi biblioteca</h1>

            <nav>
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        aria-pressed={t.key === myState}
                        onClick={() => goTo(t.key)}
                        className={styles.tabs}
                    >
                        {t.label}
                    </button>
                ))}
            </nav>

            {loading ? (
                <LoadingSpinner />
            ) : error ? (
                <p role="alert">{error}</p>
            ) : items.length === 0 ? (
                <p>Aún no tienes películas aquí.</p>
            ) : (
                <div className="gridList">
                    {items.map((m) => (
                        <MovieCard
                            key={m.id}
                            tmdbId={m.tmdb_id}
                            title={m.title}
                            year={m.release_date?.slice(0, 4)}
                            poster={m.poster_url}
                            rating={m.state?.rating}
                            liked={m.state?.liked}
                        />
                    ))}
                </div>
            )}

            {lastPage > 1 && !loading && (
                <div className={styles.pagination}>
                    <button
                        className={styles.pageButton}
                        disabled={page <= 1}
                        onClick={() => goTo(myState, page - 1)}
                    >
                        ← Anterior
                    </button>

                    <span className={styles.pageInfo}>
                        Página <strong>{page}</strong> de {lastPage}
                    </span>

                    <button
                        className={styles.pageButton}
                        disabled={page >= lastPage}
                        onClick={() => goTo(myState, page + 1)}
                    >
                        Siguiente →
                    </button>
                </div>
            )}
        </>
    )
}