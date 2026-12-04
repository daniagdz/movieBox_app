import { useEffect, useRef, useState } from 'react'
import { getMovieState, updateMovieState } from '../api/movies'
import styles from './MovieActions.module.css'
import LoadingSpinner from './LoadingSpinner'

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


    //Actualizacion optimista: se cambia la UI cuando se pulsa sin esperar respuesta del back
    const isSaving = useRef(false)
    const change = async (changes) => {

        //comprobamos si hay peticion en curso (control de N clics)
        if (isSaving.current) {
            return
        }
        isSaving.current = true

        const prevState = { ...state }

        setState((prev) => ({
            ...prev, //valores previos de los estados
            ...changes
        }))
        //setSaving(true) -> esta linea relantizaba el cambio visual de los estados
        setError(null)

        try {
            const data = await updateMovieState(tmdbId, changes)
            setState(data.state)

            if (onStateChange) {
                onStateChange(data)
            }

        } catch (err) {
            setState(prevState)
            setError(err.errors?.rating?.[0] ?? "No se ha podido guardar el cambio")

        } finally {
            isSaving.current = false
        }
    }

    if (!state) {
        return (
            error ? <p role="alert">{error}</p> : <LoadingSpinner />
        )
    }

    return (
        <section>
            <h2>Tu estado</h2>

            <button aria-pressed={state.watched}
                onClick={() => change({ watched: !state.watched })}>
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 15 15"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg">
                    <path
                        d="M7.49991 0.877045C3.84222 0.877045 0.877075 3.84219 0.877075 7.49988C0.877075 11.1575 3.84222 14.1227 7.49991 14.1227C11.1576 14.1227 14.1227 11.1575 14.1227 7.49988C14.1227 3.84219 11.1576 0.877045 7.49991 0.877045ZM1.82708 7.49988C1.82708 4.36686 4.36689 1.82704 7.49991 1.82704C10.6329 1.82704 13.1727 4.36686 13.1727 7.49988C13.1727 10.6329 10.6329 13.1727 7.49991 13.1727C4.36689 13.1727 1.82708 10.6329 1.82708 7.49988ZM10.1589 5.53774C10.3178 5.31191 10.2636 5.00001 10.0378 4.84109C9.81194 4.68217 9.50004 4.73642 9.34112 4.96225L6.51977 8.97154L5.35681 7.78706C5.16334 7.59002 4.84677 7.58711 4.64973 7.78058C4.45268 7.97404 4.44978 8.29061 4.64325 8.48765L6.22658 10.1003C6.33054 10.2062 6.47617 10.2604 6.62407 10.2483C6.77197 10.2363 6.90686 10.1591 6.99226 10.0377L10.1589 5.53774Z"
                        fill={state.watched ? "#ffb020" : "currentColor"}
                        fill-rule="evenodd"
                        clip-rule="evenodd">
                    </path>
                </svg>
                <span className={`${styles.watchedIcon} ${state.watched ? styles.watchedIconW : ''} `} >Visto</span>
            </button>

            <button aria-pressed={state.liked}
                onClick={() => change({ liked: !state.liked })}>
                {state.liked ? (
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M1.35248 4.90532C1.35248 2.94498 2.936 1.35248 4.89346 1.35248C6.25769 1.35248 6.86058 1.92336 7.50002 2.93545C8.13946 1.92336 8.74235 1.35248 10.1066 1.35248C12.064 1.35248 13.6476 2.94498 13.6476 4.90532C13.6476 6.74041 12.6013 8.50508 11.4008 9.96927C10.2636 11.3562 8.92194 12.5508 8.00601 13.3664C7.94645 13.4194 7.88869 13.4709 7.83291 13.5206C7.64324 13.6899 7.3568 13.6899 7.16713 13.5206C7.11135 13.4709 7.05359 13.4194 6.99403 13.3664C6.0781 12.5508 4.73641 11.3562 3.59926 9.96927C2.39872 8.50508 1.35248 6.74041 1.35248 4.90532Z"
                            fill="#ffb020"
                            fill-rule="evenodd"
                            clip-rule="evenodd"
                        >
                        </path>
                    </svg>
                ) : (
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M4.89346 2.35248C3.49195 2.35248 2.35248 3.49359 2.35248 4.90532C2.35248 6.38164 3.20954 7.9168 4.37255 9.33522C5.39396 10.581 6.59464 11.6702 7.50002 12.4778C8.4054 11.6702 9.60608 10.581 10.6275 9.33522C11.7905 7.9168 12.6476 6.38164 12.6476 4.90532C12.6476 3.49359 11.5081 2.35248 10.1066 2.35248C9.27059 2.35248 8.81894 2.64323 8.5397 2.95843C8.27877 3.25295 8.14623 3.58566 8.02501 3.88993C8.00391 3.9429 7.98315 3.99501 7.96211 4.04591C7.88482 4.23294 7.7024 4.35494 7.50002 4.35494C7.29765 4.35494 7.11523 4.23295 7.03793 4.04592C7.01689 3.99501 6.99612 3.94289 6.97502 3.8899C6.8538 3.58564 6.72126 3.25294 6.46034 2.95843C6.18109 2.64323 5.72945 2.35248 4.89346 2.35248ZM1.35248 4.90532C1.35248 2.94498 2.936 1.35248 4.89346 1.35248C6.0084 1.35248 6.73504 1.76049 7.20884 2.2953C7.32062 2.42147 7.41686 2.55382 7.50002 2.68545C7.58318 2.55382 7.67941 2.42147 7.79119 2.2953C8.265 1.76049 8.99164 1.35248 10.1066 1.35248C12.064 1.35248 13.6476 2.94498 13.6476 4.90532C13.6476 6.74041 12.6013 8.50508 11.4008 9.96927C10.2636 11.3562 8.92194 12.5508 8.00601 13.3664C7.94645 13.4194 7.88869 13.4709 7.83291 13.5206C7.64324 13.6899 7.3568 13.6899 7.16713 13.5206C7.11135 13.4709 7.05359 13.4194 6.99403 13.3664C6.0781 12.5508 4.73641 11.3562 3.59926 9.96927C2.39872 8.50508 1.35248 6.74041 1.35248 4.90532Z"
                            fill="currentColor"
                            fill-rule="evenodd"
                            clip-rule="evenodd">
                        </path>
                    </svg>
                )}
                <span className={`${styles.mgIcon} ${state.liked ? styles.mgIconLiked : ''} `} >Me gusta</span>
            </button>

            <button aria-pressed={state.watchlisted}
                onClick={() => change({ watchlisted: !state.watchlisted })}>
                {state.watchlisted ? (
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg">
                        <path
                            d="M3.5 2C3.22386 2 3 2.22386 3 2.5V13.5C3 13.6818 3.09864 13.8492 3.25762 13.9373C3.41659 14.0254 3.61087 14.0203 3.765 13.924L7.5 11.5896L11.235 13.924C11.3891 14.0203 11.5834 14.0254 11.7424 13.9373C11.9014 13.8492 12 13.6818 12 13.5V2.5C12 2.22386 11.7761 2 11.5 2H3.5Z"
                            fill="#ffb020"
                            fill-rule="evenodd"
                            clip-rule="evenodd">
                        </path>
                    </svg>
                ) : (
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg">
                        <path
                            d="M3 2.5C3 2.22386 3.22386 2 3.5 2H11.5C11.7761 2 12 2.22386 12 2.5V13.5C12 13.6818 11.9014 13.8492 11.7424 13.9373C11.5834 14.0254 11.3891 14.0203 11.235 13.924L7.5 11.5896L3.765 13.924C3.61087 14.0203 3.41659 14.0254 3.25762 13.9373C3.09864 13.8492 3 13.6818 3 13.5V2.5ZM4 3V12.5979L6.97 10.7416C7.29427 10.539 7.70573 10.539 8.03 10.7416L11 12.5979V3H4Z"
                            fill="currentColor"
                            fill-rule="evenodd"
                            clip-rule="evenodd">
                        </path>
                    </svg>
                )}
                <span className={`${styles.bookMarkedIcon} ${state.watchlisted ? styles.bookMarked : ''} `} >Pendiente</span>
            </button>

            {/*CAMBIAR: para que sea por estrellas o algo*/}
            <span>
                <label htmlFor="rating">Tu nota: </label>
                <select id="rating" value={state.rating ?? ''}
                    onChange={(e) => change({ rating: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">Sin nota</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n}</option>
                    ))}
                </select>
            </span>

            {error && <p role="alert">{error}</p>}
        </section>
    )

}