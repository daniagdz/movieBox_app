import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getLibrary } from '../api/movies'
import { getLists } from '../api/lists'
import MovieRow from '../components/MovieRow'
import LoadingSpinner from '../components/LoadingSpinner'
import styles from './Profile.module.css'

export default function Profile() {
  const { user } = useAuth()
  const [watched, setWatched] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)


  useEffect(() => {
    const abortContr = new AbortController()
    const { signal } = abortContr

    //hacemos 3 peticiones en paralelo
    Promise.all([
      getLibrary('watched', 1, signal),
      getLibrary('watchlisted', 1, signal),
      getLists(signal),
    ])
      .then(([w, wl, l]) => {
        setWatched(w.data.slice(0, 6))
        setWatchlist(wl.data.slice(0, 6))
        setLists(l)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })

    return () => abortContr.abort()

  }, [])

  if (loading) return <LoadingSpinner />
  if (error) return <p role="alert">{error}</p>

  return (
    <>
      <h1>Hola, {user.name}</h1>

      <MovieRow title="Últimas vistas" movies={watched} moreTo="/library?state=watched" />
      <MovieRow title="Pendientes" movies={watchlist} moreTo="/library?state=watchlisted" />

      <section className={styles.lists}>
        <h2 className={styles.lists__title}>Tus listas</h2>

        {lists.length === 0 ? (
          <p className={styles.lists__empty}>
            Aún no tienes listas. <Link className={styles.createLink} to="/lists">Crea una</Link>.
          </p>
        ) : (
          <ul className={styles.lists__grid}>
            {lists.slice(0, 5).map((l) => (
              <li key={l.id} className={styles.lists__item}>
                <Link to={`/lists/${l.id}`}>
                  <span className={styles.lists__name}>{l.name}</span>
                  <span className={styles.lists__count}>
                    {l.movies_count} películas
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link to="/lists" className={styles.lists__more}>
          Ver todas las listas →
        </Link>
      </section>
    </>
  )
}