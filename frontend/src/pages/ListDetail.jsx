import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getList, updateList, deleteList, removeMovieFromList } from '../api/lists'
import MovieCard from '../components/MovieCard'
import { posterUrl } from '../utils/image'

import styles from './ListDetail.module.css'
import Modal from '../components/Modal'
import LoadingSpinner from '../components/LoadingSpinner'


const POSTER = 'https://image.tmdb.org/t/p/w342'

export default function ListDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [list, setList] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [name, setName] = useState('')
    const [showEditModal, setShowEditModal] = useState(false)
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [description, setDescription] = useState('')

    useEffect(() => {
        const abortContr = new AbortController()
        setLoading(true)
        setError(null)

        getList(id, abortContr.signal)
            .then((data) => {
                setList(data)
                setName(data.name)
                setDescription(data.description ?? '')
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

    const handleUpdateList = async (e) => {
        e.preventDefault()

        try {
            const updated = await updateList(id, {
                name,
                description
            })

            setList({
                ...list,
                name: updated.name,
                description: updated.description
            })

            setShowEditModal(false)
            setError(null)

        } catch (err) {
            setError(err.errors?.name?.[0] ??
                err.errors?.description?.[0] ??
                err.message)
        }
    }

    const handleDelete = async () => {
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
                ...list, //guarda objeto list
                movies: list.movies.filter((m) => m.id !== movie.id) //se modifica su propiedad movies
            })

        } catch (err) {
            setError(err.message)
        }
    }

    if (loading) return <LoadingSpinner />
    if (!list) return <p role="alert">{error}</p>

    return (
        <>
            <Link to="/lists">← Mis listas</Link>

            <h1>{list.name}</h1>

            {list.description && (
                <div className={styles.descriptionContainer}>
                    <p>{list.description}</p>
                </div>
            )}
            <div className={styles.actions}>
                <button onClick={() => {
                    setName(list.name)
                    setDescription(list.description ?? '')
                    setError(null)
                    setShowEditModal(true)
                }}>
                    Renombrar
                </button>
                <button onClick={() => setShowDeleteModal(true)}>Borrar lista</button>
            </div >

            {error && <p role="alert">{error}</p>}
            {list.movies.length === 0 && <p>Esta lista está vacía. Añade películas desde su ficha.</p>}

            <div className="gridList">
                {list.movies.map((m) => (
                    <MovieCard key={m.id} tmdbId={m.tmdb_id} title={m.title}
                        year={m.release_date?.slice(0, 4)} poster={m.posterUrl ?? posterUrl(m.poster_path)}>
                        <button className="card__action" onClick={() => handleRemoveMovie(m)}>Quitar</button>
                    </MovieCard>
                ))}
            </div>


            {showEditModal && (
                <Modal
                    title="Editar lista"
                    onClose={() => setShowEditModal(false)}
                >
                    <form onSubmit={handleUpdateList}>
                        <label htmlFor="listName">Nombre</label>
                        <input
                            id="listName"
                            className={styles.inputName}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={100}
                            required
                        />

                        <label htmlFor="listDescription">Descripción</label>
                        <textarea
                            id="listDescription"
                            className={styles.inputDescription}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            maxLength={1000}
                            rows={4}
                        />

                        {error && <p role="alert">{error}</p>}

                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                onClick={() => setShowEditModal(false)}
                            >
                                Cancelar
                            </button>

                            <button type="submit" className="btn--primary">
                                Guardar
                            </button>
                        </div>
                    </form>
                </Modal>
            )}


            {showDeleteModal && (
                <Modal
                    title="Eliminar lista"
                    onClose={() => setShowDeleteModal(false)}
                >
                    <p>¿Seguro que quieres eliminar la lista "{list.name}"?</p>
                    <p>Esta acción no se puede deshacer.</p>

                    <div className={styles.modalActions}>
                        <button
                            type="button"
                            onClick={() => setShowDeleteModal(false)}
                        >
                            Cancelar
                        </button>

                        <button
                            type="button"
                            onClick={handleDelete}
                            className={styles.deleteButton}
                        >
                            Eliminar
                        </button>
                    </div>
                </Modal>
            )}

        </>
    )
}