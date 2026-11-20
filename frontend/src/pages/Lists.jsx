import { useEffect, useState } from "react";
import { Link } from 'react-router-dom'
import { getLists, createList, deleteList } from '../api/lists'

export default function Lists() {
    const [lists, setLists] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [formErrors, setFormErrors] = useState({})
    const [saving, setSaving] = useState(false)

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
        //MODIFICAR: generar un modal para esto
        if (!window.confirm(`Borrar la lista "${list.name}"?`)) {
            return
        }

        try {
            await deleteList(list.id)
            setLists(lists.filter((l) => l.id !== list.id))

        } catch (err) {
            setError(err.message)
        }
    }

    //MODIFICAR: el form que sea un modal u otra pag al que acceder con un boton o algo
    return (
        <>
            <h1>Mis listas</h1>
            <form onSubmit={handleCreate}>
                <input value={name} onChange={(e) => setName(e.target.value)}
                    placeholder="Nombre de la lista" maxLength={100} required />
                {formErrors.name && <p role="alert">{formErrors.name[0]}</p>}
                <input value={description} onChange={(e) => setDescription(e.target.value)}
                    placeholder="Descripción (opcional)" maxLength={1000} />
                {formErrors.description && <p role="alert">{formErrors.description[0]}</p>}
                {formErrors.general && <p role="alert">{formErrors.general[0]}</p>}
                <button disabled={saving}>{saving ? 'Creando...' : 'Crear lista'}</button>
            </form>

            {loading && <p>Cargando...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && lists.length === 0 && <p>Aún no tienes listas.</p>}

            <ul>
                {lists.map((l) => (
                    <li key={l.id}>
                        <Link to={`/lists/${l.id}`}>{l.name}</Link>
                        <span> ({l.movies_count} {l.movies_count === 1 ? 'película' : 'películas'})</span>
                        <button onClick={() => handleDelete(l)}>Borrar</button>
                    </li>
                ))}
            </ul>
        </>
    )
}