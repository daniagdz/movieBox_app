import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getList, updateList, deleteList, removeMovieFromList } from '../api/lists'
import MovieCard from '../components/MovieCard'
import { posterUrl } from '../utils/image'

const POSTER = 'https://image.tmdb.org/t/p/w342'

export default function ListDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [list, setList] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [editing, setEditing] = useState(false)
    const [name, setName] = useState('')

    useEffect(() => {
        const abortContr = new AbortController()
        setLoading(true)
        setError(null)

        getList(id, abortContr.signal)
            .then((data) => {
                setList(data)
                setName(data.name)
            })
            .catch((err) => {
                if (err.name === 'AbortError') {
                    return
                }

                if (err.status === 403) {
                    setError('No tiene acceso a esta lista')

                } else if (err.status === 404) {
                    setError('Lista no encontrada')
                } else {
                    setError(err.message)
                }
            })
            .finally(() => {
                if (!abortContr.signal.aborted) {
                    setLoading(false)
                }
            })

        return () => abortContr.abort()

    }, [id])

    const handleRename = async (e) => {
        e.preventDefault()
        try {
            const updated = await updateList(id, { name })
            setList({ ...list, name: updated.name })
            setEditing(false)

        } catch (err) {
            setError(err.errors?.name?.[0] ?? err.message)
        }
    }

    const handleDelete = async () => {
        if (!window.confirm(`¿Borrar la lista "${list.name}"?`)) {
            return
        }

        try {
            await deleteList(id)
            navigate('/lists')

        } catch (err) {
            setError(err.message)
        }
    }


    const handleRemoveMovie = async (movie) => {
        try {
            await removeMovieFromList(id, movie.tmdb_id)
            setList({
                ...list,
                movie: list.movies.filter((m) => m.id !== movie.id)
            })

        } catch (err) {
            setError(err.message)
        }
    }

    if (loading) return <p>Cargando...</p>
    if (!list) return <p role="alert">{error}</p>

    return (
        <>
            <Link to="/lists">← Mis listas</Link>

            {editing ? (
                <form onSubmit={handleRename}>
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
                    <button>Guardar</button>
                    <button type="button" onClick={() => { setEditing(false); setName(list.name) }}>Cancelar</button>
                </form>
            ) : (
                <h1>{list.name}</h1>
            )}
            {list.description && <p>{list.description}</p>}

            <button onClick={() => setEditing(true)}>Renombrar</button>
            <button onClick={handleDelete}>Borrar lista</button>

            {error && <p role="alert">{error}</p>}
            {list.movies.length === 0 && <p>Esta lista está vacía. Añade películas desde su ficha.</p>}

            <div className="gridList">
                {list.movies.map((m) => (
                    <MovieCard key={m.id} tmdbId={m.tmdb_id} title={m.title}
                        year={m.release_date?.slice(0, 4)} poster={ m.posterUrl ?? posterUrl(m.poster_path)}>
                        <button className="card__action" onClick={() => handleRemoveMovie(m)}>Quitar</button>
                    </MovieCard>
                ))}
            </div>
        </>
    )
}