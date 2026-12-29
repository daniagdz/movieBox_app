import { request } from './client'

export const getForYou = (signal) => request('/api/discover/for-you', { signal })

export const getByGenres = (signal) => request('/api/discover/by-genres', { signal })

export const getTopApp = (signal) => request('/api/discover/top-app', { signal })

export const getTopTmdb = (signal) => request('/api/discover/top-tmdb', { signal })

export const getRecentTmdb = (signal) => request('/api/discover/recent-tmdb', { signal })