import MovieCard from "./MovieCard"
import { Link } from "react-router-dom"

export default function MovieRow({ title, movies, moreTo }) {

    return (
        <>
            <section>
                <h2>
                    {title}
                </h2>
                <Link to={moreTo}>Ver todas</Link>

                {movies.length === 0 ? (
                    <p>No hay información en el menú</p>

                ) : (
                    <div className="gridList">
                        {movies.map((m) => (
                            <MovieCard key={m.id} tmdbId={m.tmdb_id} title={m.title}
                                year={m.release_date?.slice(0, 4)} poster={m.poster_url}
                                rating={m.state?.rating} />
                        ))}
                    </div>
                )}

                
            </section>
        </>
    )
}