import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getLibrary } from '../api/movies'
import { getLists } from '../api/lists'
import LoadingSpinner from '../components/LoadingSpinner'
import { getStats } from '../api/stats'

import styles from './Profile.module.css'


function StatCard({ label, value }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statCard__value}> {value} </span>
      <span className={styles.statCard__label}> {label} </span>
    </div>
  )
}


function BarList({ items }) {
  const max = Math.max(...items.map((i) => i.count), 1)

  return (
    <ul className={styles.barList}>
      {items.map((i) => (
        <li key={i.label} className={styles.barList__row}>
          <span className={styles.barList__label}> {i.label} </span>
          <span className={styles.barList__track}>
            <span
              className={styles.barList__fill}
              style={{ width: `${(i.count / max) * 100}%` }}
            >
            </span>
            <span className={styles.barList__count}>{i.count}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}


function RatingChart({ distribution }) {
  const max = Math.max(...distribution.map((d) => d.count), 1)

  return (
    <div className={styles.ratingChart} role="img" aria-label="Número de películas por nota">
      {distribution.map((d) => (
        <div
          key={d.rating}
          className={styles.ratingChart__col}
          title={`${d.count} con nota ${d.rating}`}
        >
          <div className={styles.ratingChart__area}>
            <span className={styles.ratingChart__count}>{d.count > 0 ? d.count : ''}</span>
            <span
              className={styles.ratingChart__bar}
              style={{ height: `calc((100% - 1.4rem) * ${d.count / max})` }}
            />
          </div>
          <span className={styles.ratingChart__label}>{d.rating}</span>
        </div>
      ))}
    </div>
  )
}



export default function Profile() {
  const { user } = useAuth()

  const [lists, setLists] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)


  useEffect(() => {
    const abortContr = new AbortController()
    const { signal } = abortContr

    //hacemos 3 peticiones en paralelo
    Promise.all([
      getLists(signal),
      getStats(signal)
    ])
      .then(([l, s]) => {
        setLists(l),
          setStats(s)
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

  const { totals, rating, genres, decades } = stats

  const userSince = stats.member_since
    ? new Date(stats.member_since).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    : null

  const isEmpty = totals.watched === 0 && totals.rated === 0


  return (
    <>
      <header className={styles.header}>
        <h1>{user.name}</h1>
        <p className={styles.header__meta}>
          {user.email}
          {userSince && ` · Miembro desde ${userSince}`}
        </p>
      </header>

      <section className={styles.statsGrid}>
        <StatCard label="Vistas" value={totals.watched} />
        <StatCard label="Pendientes" value={totals.watchlisted} />
        <StatCard label="Favoritas" value={totals.liked} />
        <StatCard label="Puntuadas" value={totals.rated} />
        <StatCard label="Listas" value={totals.lists} />
      </section>


      {isEmpty ? (
        <p className={styles.empty}>
          Aún no hay estadísticas que mostrar. <Link to="/search">Busca una película</Link> y
          márcala como vista o ponle nota.
        </p>

      ) : (
        <>
          {totals.rated > 0 && (
            <section className={styles.panel}>
              <div className={styles.panel__head}>
                <h2 className={styles.panel__title}>Tus notas</h2>
                <p className={styles.average}>
                  <span className={styles.average__value}>{rating.average}</span>
                  <span className={styles.average__unit}> / 10 de media</span>
                </p>
              </div>
              <RatingChart distribution={rating.distribution} />
            </section>
          )}

          <div className={styles.panels}>
            {genres.length > 0 && (
              <section className={styles.panel}>
                <h2 className={styles.panel__title}>Géneros que más ves</h2>
                <BarList
                  items={genres.map((g) => ({
                    label: g.name ?? `Género ${g.id}`,
                    count: g.count,
                  }))}
                />
                {stats.genres_pending > 0 && (
                  <p className={styles.note}>
                    Aún faltan por clasificar {stats.genres_pending} películas vistas. Se irán
                    completando solas al volver a entrar.
                  </p>
                )}
              </section>
            )}

            {decades.length > 0 && (
              <section className={styles.panel}>
                <h2 className={styles.panel__title}>Vistas por década de estreno</h2>
                <BarList
                  items={decades.map((d) => ({ label: `${d.decade}s`, count: d.count }))}
                />
              </section>
            )}
          </div>
        </>
      )}

      < section className={styles.lists}>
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
      </section >
    </>
  )
}