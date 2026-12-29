import MovieCard from "./MovieCard"
import { Link } from "react-router-dom"
import { posterUrl } from "../utils/image"

export default function MovieRow({ title, movies, moreTo }) {

    return (
        <>
            <section className="movieRow">
                <h2>
                    {title}
                </h2>
                {moreTo && <Link to={moreTo}>Ver todas</Link>}

                {movies.length === 0 ? (
                    <p>No hay información en el menú</p>

                ) : (
                    <div className="gridList">
                        {movies.map((m) => (
                            <MovieCard key={m.id} tmdbId={m.tmdb_id} title={m.title}
                                year={m.release_date?.slice(0, 4)}
                                poster={m.poster_url ?? posterUrl(m.poster_path)}
                                rating={m.state?.rating ?? m.rating} />
                        ))}
                    </div>
                )}
            </section>
        </>
    )
}