import {request} from './client'

export const getStats = (signal) => request('/api/stats', {signal})