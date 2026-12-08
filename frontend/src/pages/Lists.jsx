import { useEffect, useState } from "react";
import { Link } from 'react-router-dom'
import { getLists, createList, deleteList } from '../api/lists'
import Modal from '../components/Modal'
import styles from './Lists.module.css'
import LoadingSpinner from "../components/LoadingSpinner";

export default function Lists() {
    const [lists, setLists] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [formErrors, setFormErrors] = useState({})
    const [saving, setSaving] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [toDelete, setToDelete] = useState(null)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        const abortContr = new AbortController()
        getLists(abortContr.signal)
            .then(setLists)
            .catch((err) => {
                if (err.name !== 'AbortError') setError(err.message)
            })
            .finally(() => {
                if (!abortContr.signal.aborted) setLoading(false)
            })
        return () => abortContr.abort()

    }, [])

    const closeForm = () => {
        setShowForm(false)
        setFormErrors({})
        setName('')
        setDescription('')
    }

    const handleCreate = async (e) => {
        e.preventDefault()
        setFormErrors({})
        setSaving(true)

        try {
            const created = await createList({ name, description: description || null })
            setLists([created, ...lists])
            setName('')
            setDescription('')

        } catch (err) {
            setFormErrors(err.errors && Object.keys(err.errors).length
                ? err.errors : { general: [err.message] }
            )

        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (list) => {
        setDeleting(true)

        try {
            await deleteList(list.id)
            setLists(lists.filter((l) => l.id !== list.id))

        } catch (err) {
            setError(err.message)

        } finally {
            setDeleting(false)
            setToDelete(null)
        }
    }

    //MODIFICAR: el form que sea un modal u otra pag al que acceder con un boton o algo
    return (
        <>
            <div className={styles.head}>
                <h1>Mis listas</h1>
                <button className="btn--primary" onClick={() => setShowForm(true)}>
                    + Nueva lista
                </button>
            </div>

            {loading && <LoadingSpinner />}
            {error && <p role="alert">{error}</p>}

            <ul className={styles.list}>
                {lists.map((l) => (
                    <li key={l.id} className={styles.card}>
                        <Link to={`/lists/${l.id}`} className={styles.link}>
                            <span className={styles.icon}>
                                {l.name.charAt(0).toUpperCase()}
                            </span>

                            <div className={styles.text}>
                                <strong className={styles.name}>{l.name}</strong>

                                {l.description && (
                                    <span className={styles.desc}>
                                        {l.description}
                                    </span>
                                )}

                                <span className={styles.count}>
                                    {l.movies_count} {l.movies_count === 1 ? 'película' : 'películas'}
                                </span>
                            </div>
                        </Link>

                        <button
                            className={styles.delete}
                            onClick={() => setToDelete(l)}
                            aria-label={`Borrar ${l.name}`}
                        >
                            Borrar
                        </button>
                    </li>
                ))}
            </ul>


            {showForm && (
                <Modal title="Nueva lista" onClose={closeForm}>
                    <form className={styles.form} onSubmit={handleCreate}>
                        <input
                            type="text"
                            placeholder="Nombre de la lista" maxLength={100} required autoFocus
                            className={styles.field}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />

                        {formErrors.name && <p className={styles.error} role="alert">{formErrors.name[0]}</p>}

                        <textarea
                            className={styles.field}
                            value={description}
                            rows={3}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Descripción (opcional)" maxLength={1000}
                        />

                        {formErrors.description && <p className={styles.error} role="alert">{formErrors.description[0]}</p>}
                        {formErrors.general && <p className={styles.error} role="alert">{formErrors.general[0]}</p>}


                        <div className={styles.actions}>
                            <button type="button" onClick={closeForm}>Cancelar</button>
                            <button className="btn--primary" disabled={saving}>
                                {saving ? 'Creando...' : 'Crear lista'}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {toDelete && (
                <Modal title="Borrar lista" onClose={() => setToDelete(null)}>
                    <p>¿Borrar «{toDelete.name}»? Las películas no se borran, solo la lista.</p>
                    <div className={styles.actions}>
                        <button
                            type="button"
                            onClick={() => setToDelete(null)}
                            disabled={deleting}
                        >
                            Cancelar
                        </button>

                        <button
                            type="button"
                            className={styles.danger}
                            onClick={() => handleDelete(toDelete)}
                            disabled={deleting}
                        >
                            {deleting ? 'Eliminando...' : 'Eliminar'}
                        </button>
                    </div>
                </Modal>
            )}
        </>
    )
}