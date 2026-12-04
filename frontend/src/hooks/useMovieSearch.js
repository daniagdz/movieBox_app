import { useEffect, useState } from 'react'
import { searchMovies } from '../api/movies'


export default function useMovieSearch(query) {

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

        return (
            () => {
                clearTimeout(timer) //cancelar temporizador si no pasan 300ms -> evita una segunda busqueda que no corresponda con el texto
                abortContr.abort() //cancela fetch si ya se habia iniciado -> gracias a pasar 'abortcontr.signal' a searchMovies
            }
        )

    }, [query])

    return{ results, loading, error}
}