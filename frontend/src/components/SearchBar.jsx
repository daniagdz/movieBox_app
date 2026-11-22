import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useMovieSearch from '../hooks/useMovieSearch'
import styles from "./SearchBar.module.css"


const POSTER = 'https://image.tmdb.org/t/p/w92'
const MAX_RESULTS = 6

export default function SearchBar() {

    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)

    const { results, loading, error } = useMovieSearch(query)
    const navigate = useNavigate()
    const location = useLocation()
    const box = useRef()

    useEffect(() => {
        setOpen(false)

    }, [location])

    useEffect(() => {
        const onClick = (e) => {
            if (box.current && !box.current.contains(e.target)) {
                setOpen(false)
            }
        }

        document.addEventListener('mousedown', onClick)
        return (
            () => document.removeEventListener('mousedown', onClick)
        )

    }, [])


    const handleSubmit = (e) => {
        e.preventDefault()
        const q = query.trim()

        if (q.length < 2) {
            return
        }

        setOpen(false)
        navigate(`/search?q=${encodeURIComponent(q)}`)

    }

    const showPanel = open && query.trim().length >= 2

    return (
        <>
            <div className={styles.search} ref={box}>
                <form onSubmit={handleSubmit} role="search" className={styles.search__form}>
                    <svg
                        width="20"
                        height="20"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className={styles.search__icon}
                    >
                        <path
                            d="M10 6.5C10 8.433 8.433 10 6.5 10C4.567 10 3 8.433 3 6.5C3 4.567 4.567 3 6.5 3C8.433 3 10 4.567 10 6.5ZM9.30884 10.0159C8.53901 10.6318 7.56251 11 6.5 11C4.01472 11 2 8.98528 2 6.5C2 4.01472 4.01472 2 6.5 2C8.98528 2 11 4.01472 11 6.5C11 7.56251 10.6318 8.53901 10.0159 9.30884L12.8536 12.1464C13.0488 12.3417 13.0488 12.6583 12.8536 12.8536C12.6583 13.0488 12.3417 13.0488 12.1464 12.8536L9.30884 10.0159Z"
                            fill="currentColor"
                            fill-rule="evenodd"
                            clip-rule="evenodd"
                        >
                        </path>
                    </svg>

                    <input
                        type="text"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
                        onFocus={() => setOpen(true)}
                        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
                        placeholder='Buscar una película'
                        maxLength={100}
                        aria-label="Buscar una película" //accesibilidad cuando no hay texto visible -> leido por lector pantalla
                        className={styles.search__input}
                    />
                </form>

                {/*DANI CAMBIO: maybe convertir esto a un modal o hacer que haga una especie de overlay con fondo borroso */}
                {showPanel && (
                    <div className={styles.search__panel}>
                        {loading && <p className={styles.search__status}>Buscando...</p>}
                        {error && <p className={styles.search__status} role="alert">{error}</p>}
                        {results && results.length === 0 && !loading && (
                            <p className={styles.search__status}>Sin resultados.</p>
                        )}

                        <ul>
                            {results?.slice(0, MAX_RESULTS).map((m) => (
                                <li key={m.id}>
                                    <Link to={`/movie/${m.id}`} className={styles.search__item}>
                                        {m.poster_path ?
                                            <img src={POSTER + m.poster_path} alt="" />
                                            : <span className={styles.search__noimg} />
                                        }
                                        <span>{m.title} ({m.release_date?.slice(0, 4) ?? 's. f.'})</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>

                        {results && results.length > 0 && (
                            <Link
                                className={styles.search__more}
                                to={`/search?q=${encodeURIComponent(query.trim())}`}
                            >
                                Ver todos los resultados
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </>
    )

}