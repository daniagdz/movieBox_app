import { useEffect, useRef, useState } from 'react'
import { getMovieState, updateMovieState } from '../api/movies'

export default function MovieActions({ tmdbId, onStateChange }) {
    const [state, setState] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        const abortContr = new AbortController()
        setState(null)

        getMovieState(tmdbId, abortContr.signal)
            .then((data) => setState(data.state))
            .catch((err) => {
                if (err.name !== 'AbortError') {
                    setError(err.message)
                }
            })

        return (
            () => abortContr.abort()
        )

    }, [tmdbId])


    const isSaving = useRef(false)
    const change = async (changes) => {

        //comprobamos si hay peticion en curso (control de N clics)
        if(isSaving.current){
            return
        }
        isSaving.current = true

        const prevState = {...state}

        setState((prev) => ({
            ...prev, 
            ...changes
        }))
        //setSaving(true) -> esta linea relantiza el cambio visual de los estados
        setError(null)
      
        try {
            const data = await updateMovieState(tmdbId, changes)
            setState(data.state)

            if(onStateChange){
                onStateChange(data)
            }

        } catch (err) {
            setState(prevState)
            setError(err.errors?.rating?.[0] ?? "No se ha podido guardar el cambio")

        } finally {
            isSaving.current =  false
        }
    }

    if (!state) {
        return (
            error ? <p role="alert">{error}</p> : <p>Cargando...</p>
        )
    }

    return (
        <section>
            <h2>Tu estado</h2>

            <button  aria-pressed={state.watched}
                onClick={() => change({ watched: !state.watched })}>
                {state.watched ? '✓ Vista' : 'Marcar como vista'}
            </button>

            <button  aria-pressed={state.liked}
                onClick={() => change({ liked: !state.liked })}>
                {state.liked ? '♥ Me gusta' : 'Me gusta'}
            </button>

            <button aria-pressed={state.watchlisted}
                onClick={() => change({ watchlisted: !state.watchlisted })}>
                {state.watchlisted ? '✓ En pendientes' : 'Añadir a pendientes'}
            </button>

            <div>
                <label htmlFor="rating">Tu nota: </label>
                <select id="rating"  value={state.rating ?? ''}
                    onChange={(e) => change({ rating: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">Sin nota</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n}</option>
                    ))}
                </select>
            </div>

            {error && <p role="alert">{error}</p>}
        </section>
    )

}