import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLists, addMovieToList } from '../api/lists'
import Modal from './Modal'
import styles from './AddToList.module.css'
import LoadingSpinner from './LoadingSpinner'

export default function AddToList({ tmdbId }) {
    const [open, setOpen] = useState(false)
    const [lists, setLists] = useState(null)
    const [status, setStatus] = useState({})
    const [busyId, setBusyId] = useState(null)
    const [error, setError] = useState(null)

    const openModal = async () => {
        setOpen(true)
        setError(null)
        setStatus({})
        try {
            setLists(await getLists())

        } catch (err) {
            setError(err.message)
        }
    }


    const handleAddMovie = async (list) => {

        setBusyId(list.id)
        setError(null)

        try {
            const updated = await addMovieToList(list.id, tmdbId)
            /*
            CAMBIAR:
                mirar 2026/11/18 en "documentacion" para ver por que no comparar id
                Además, igual hay que modificar algo para optimizar según como decida 
                    implementar esto
            */
            const alreadyIn = updated.movies_count === list.movies_count

            setStatus((s) => ({ ...s, [list.id]: alreadyIn ? 'already' : 'added' }))
            setLists(lists.map((l) =>
                l.id === list.id ? { ...l, movies_count: updated.movies_count } : l))

        } catch (err) {
            setError(err.status === 404 ? 'Película no encontrada.' : err.message)
        } finally {
            setBusyId(false)
        }
    }


    return (
        <>
            <button onClick={openModal} className={styles.addList}>＋ Añadir a lista</button>

            {open && (
                <Modal
                    title="Añadir a una lista"
                    onClose={() => setOpen(false)}
                >
                    {error && <p role="alert" className={styles.error}>{error}</p>}
                    {!lists && !error && <LoadingSpinner />}

                    {lists && lists.length === 0 && (
                        <p>Aún no tienes listas. <Link className={styles.createLink} to="/lists">Crea una</Link>.</p>
                    )}

                    <ul className={styles.list}>
                        {lists?.map((l) => (
                            <li key={l.id}>
                                <button className={styles.item} disabled={busyId === l.id}
                                    onClick={() => handleAddMovie(l)}>
                                    <span>{l.name}</span>
                                    <span className={styles.meta}>
                                        {status[l.id] === 'added' && '✓ Añadida'}
                                        {status[l.id] === 'already' && 'Ya estaba'}
                                        {!status[l.id] && `${l.movies_count} películas`}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </Modal>
            )}
        </>
    )
}