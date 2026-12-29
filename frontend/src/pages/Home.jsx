import { useEffect, useState } from 'react'
import { getLibrary } from '../api/movies'
import { getLists } from '../api/lists'
import { getForYou, getByGenres, getTopApp, getTopTmdb, getRecentTmdb } from '../api/discover'
import MovieRow from '../components/MovieRow'
import LoadingSpinner from '../components/LoadingSpinner'


const DISCOVER = {
  forYou: getForYou,
  byGenres: getByGenres,
  topApp: getTopApp,
  topTmdb: getTopTmdb,
  recent: getRecentTmdb,
}

const ROW_SIZE = 6

export default function Home() {
  const [watched, setWatched] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [discover, setDiscover] = useState({})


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


  useEffect(() => {
    const abortContr = new AbortController()
    const { signal } = abortContr

    Object.entries(DISCOVER).forEach(([key, fetchSection]) => {
      fetchSection(signal)
        .then((res) => setDiscover((prev) => ({
          ...prev, [key]: res
        })))
        .catch(() => { })
    })

    return () => abortContr.abort()

  }, [])


  if (loading) return <LoadingSpinner />
  if (error) return <p role="alert">{error}</p>

  const genreNames = discover.byGenres?.genres
    .map((g) => g.name)
    .filter(Boolean)
    .join(', ')

  return (
    <>

      <MovieRow title="Últimas vistas" movies={watched} moreTo="/library?state=watched" />
      <MovieRow title="Pendientes" movies={watchlist} moreTo="/library?state=watchlisted" />

      {discover.forYou && (
        discover.forYou.seeds === 0 ? (
          <section>
            <h2>Recomendadas para ti</h2>
            <p>Marca películas como favoritas o puntúalas con 7 o más para recibir recomendaciones.</p>
          </section>
        ) : (
          <MovieRow title="Recomendadas para ti" movies={discover.forYou.data.slice(0, ROW_SIZE)} />
        )
      )}

      {discover.byGenres && (
        discover.byGenres.genres.length === 0 ? (
          <section>
            <h2>Según tus géneros</h2>
            <p>Marca algunas películas como vistas para recibir recomendaciones por género.</p>
          </section>
        ) : (
          <MovieRow
            title={genreNames ? `Porque ves ${genreNames}` : 'Según tus géneros favoritos'}
            movies={discover.byGenres.data.slice(0, ROW_SIZE)} />
        )
      )}

      {discover.topApp && (
        <MovieRow title="Mejor valoradas en MovieBox" movies={discover.topApp.data.slice(0, ROW_SIZE)} />
      )}
      {discover.topTmdb && (
        <MovieRow title="Mejor valoradas en TMDB" movies={discover.topTmdb.data.slice(0, ROW_SIZE)} />
      )}
      {discover.recent && (
        <MovieRow title="Mejor valoradas de los últimos meses" movies={discover.recent.data.slice(0, ROW_SIZE)} />
      )}

    </>
  )
}