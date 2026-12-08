import { request } from './client'

export const searchMovies = (query, page = 1, signal) =>
    request(`/api/tmdb/search?query=${encodeURIComponent(query)}&page=${page}`, { signal })


export const getMovie = (tmdbId, signal) =>
    request(`/api/tmdb/movies/${tmdbId}`, { signal })


export const getMovieState = (tmdbId, signal) =>
    request(`/api/movies/${tmdbId}/state`, { signal })


export const updateMovieState = (tmdbId, changes) =>
    request(`/api/movies/${tmdbId}/state`, { method: 'PATCH', body: changes })


export const getLibrary = (state, page = 1, signal) =>
    request(`/api/movies?state=${state}&page=${page}`, { signal })