import { request } from './client'

export const getLists = (signal) => 
                    request('/api/lists', {signal})

export const getList = (id, signal) => 
                    request(`/api/lists/${id}`, { signal })

export const createList = (data) => 
                    request('/api/lists', { method: 'POST', body: data })

export const updateList = (id, data) => 
                    request(`/api/lists/${id}`, { method: 'PATCH', body: data })

export const deleteList = (id) => 
                    request(`/api/lists/${id}`, { method: 'DELETE' })

export const removeMovieFromList = (id, tmdbId) =>
                    request(`/api/lists/${id}/movies/${tmdbId}`, { method: 'DELETE' })

export const addMovieToList = (id, tmdbId) =>
                    request(`/api/lists/${id}/movies`, {method: 'POST', body: {tmdb_id: Number(tmdbId)}})

