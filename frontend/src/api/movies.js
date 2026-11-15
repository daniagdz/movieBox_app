import { request } from './client'

export const searchMovies = (query, page = 1, signal) =>
    request(`/api/tmdb/search?query=${encodeURIComponent(query)}&page=${page}`, {signal})