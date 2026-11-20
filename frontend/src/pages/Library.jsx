import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getLibrary } from '../api/movies'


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
                    <button key={t.key} aria-pressed={t.key === myState} onClick={() => goTo(t.key)}>
                        {t.label}
                    </button>
                ))}
            </nav>

            {loading && <p>Cargando...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !error && items.length === 0 && <p>Aún no tienes películas aquí.</p>}

            <ul>
                {items.map((m) => (
                    <li key={m.id}>
                        <Link to={`/movie/${m.tmdb_id}`}>
                            {m.poster_url && <img src={m.poster_url} alt={m.title} />}
                            <span>{m.title} ({m.release_date?.slice(0, 4) ?? 's. f.'})</span>
                        </Link>
                        {m.state?.rating && <span> ★ {m.state.rating}/10</span>}
                        {m.state?.liked && <span> ♥</span>}
                    </li>
                ))}
            </ul>

            {lastPage > 1 && (
                <div>
                    <button disabled={page <= 1} onClick={() => goTo(myState, page - 1)}>Anterior</button>
                    <span> Página {page} de {lastPage} </span>0
                    <button disabled={page >= lastPage} onClick={() => goTo(myState, page + 1)}>Siguiente</button>
                </div>
            )}
        </>
    )
}