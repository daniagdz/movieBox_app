import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { searchMovies } from '../api/movies'

const POSTER = 'https://image.tmdb.org/t/p/w300'

export default function Search() {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        const q = query.trim()

        if (q.length < 2) {
            setResults(null)
            setError(null)
            setLoading(false)
            return
        }

        //https://www.reactjs.wiki/como-puedes-abortar-una-peticion-fetch-con-use-effect-en-react
        //https://medium.com/@icjoseph/using-react-to-understand-abort-controllers-eb10654485df
        const abortContr = new AbortController()

        const timer = setTimeout(async () => {
            setLoading(true)
            setError(null)
            try {
                const data = await searchMovies(q, 1, abortContr.signal)
                setResults(data.results)

            } catch (err) {
                if (err.name === 'AbortError') {
                    console.log('se aborta peticion de busqueda')
                    return
                }

                setError(err.errors?.query?.[0] ?? err.message)

            } finally {
                if (!abortContr.signal.aborted) {
                    setLoading(false)
                }
            }
        }, 300) //delay de 300ms

        return(
            () => {
                clearTimeout(timer)
                abortContr.abort()
            }
        )

    }, [query])


    return (
        <>
            <h1>Buscar películas</h1>

                <input value={query} onChange={(e) => setQuery(e.target.value)}
                    placeholder="Título..." maxLength={100} />

            {error && <p role="alert">{error}</p>}
            {results && results.length === 0 && <p>Sin resultados.</p>}

            <ul>
                {results?.map((m) => (
                    <li key={m.id}>
                        <Link to={`/movie/${m.id}`}>
                            {m.poster_path && <img src={POSTER + m.poster_path} alt={m.title} />}
                            <span>{m.title} ({m.release_date?.slice(0, 4) ?? 's. f.'})</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </>
    )
} 