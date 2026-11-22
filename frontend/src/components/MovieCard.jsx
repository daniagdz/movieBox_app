import { Link } from 'react-router-dom'

export default function MovieCard({
    tmdbId,
    title,
    year,
    poster,
    rating,
    liked,
    children
}){

    return(
        <article className='card'>
            <Link 
                className="card__link"
                to={`/movie/${tmdbId}`} 
            >
                <div className='card__poster'>
                    {poster
                        ? <img src={poster} alt={title} loading="lazy" /> 
                        : <span className='card__noimg' > {title} </span>
                    }
                    {rating && <span className='card__rate'>★ {rating} </span>}
                    {liked && <span className='card__like'>♥</span>}
                </div>

                <h3 className='card__title'>{title}</h3>
                {year && <p className='card__year'>{year}</p>}
            </Link>
            
            {children}
        </article>
    )
}