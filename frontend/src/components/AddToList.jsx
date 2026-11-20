import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLists, addMovieToList } from '../api/lists'

export default function AddToList({ tmdbId }) {
    const [lists, setLists] = useState(null)
    const [selected, setSelected] = useState('')
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        const abortContr = new AbortController()
        getLists(abortContr.signal)
            .then(setLists)
            .catch((err) => {
                if (err.name !== 'AbortError') setError(err.message)
            })
        return () => abortContr.abort()

    }, [])


    const handleAddMovie = async (e) => {
        e.preventDefault()
        if (!selected) return

        setSaving(true)
        setMessage(null)
        setError(null)

        const list = lists.find((l) => String(l.id) === selected)

        try {
            const updated = await addMovieToList(selected, tmdbId)
            /*
            CAMBIAR:
                mirar 2026/11/18 en "documentacion" para ver por que no comparar id
                Además, igual hay que modificar algo para optimizar según como decida 
                    implementar esto
            */
            const alreadyIn = updated.movies_count === list.movies_count

            setMessage(alreadyIn ? `La película ya existía en ${list.name}` : `Película añadida a ${list.name}`)

            setLists(lists.map((l) =>
                            l.id === list.id ? { ...l, movies_count: updated.movies_count } : l))

        } catch (err) {
            setError(err.status === 404 ? 'Película no encontrada.' : err.message)
        } finally {
            setSaving(false)
        }
    }

    if (error && !lists) return <p role="alert">{error}</p>
    if (!lists) return <p>Cargando listas...</p>

    return (
        <section>
            <h2>Añadir a una lista</h2>

            {lists.length === 0 ? (
                <p>Aún no tienes listas. <Link to="/lists">Crea una</Link>.</p>
            ) : (
                <form onSubmit={handleAddMovie}>
                    <select value={selected} onChange={(e) => setSelected(e.target.value)}>
                        <option value="">Elige una lista</option>
                        {lists.map((l) => (
                            <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                    </select>
                    <button disabled={!selected || saving}>{saving ? 'Añadiendo...' : 'Añadir'}</button>
                </form>
            )}

            {message && <p>{message}</p>}
            {error && lists && <p role="alert">{error}</p>}
        </section>
    )
}