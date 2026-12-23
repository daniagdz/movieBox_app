import { createContext, useContext, useEffect, useState } from 'react'
import * as authApi from '../api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        authApi
            .fetchUser()
            .then(setUser)
            .catch(() => setUser(null))
            .finally(() => setLoading(false))
    }, [])

    useEffect(() => {
        const onExpired = () => setUser(null)
        window.addEventListener('session-expired', onExpired)
        return () => window.removeEventListener('session-expired', onExpired)
    }, [])

    const register = async (data) => {
        await authApi.fetchCsrCookie()
        setUser(await authApi.register(data))
    }

    const login = async (data) => {
        await authApi.fetchCsrCookie()
        setUser(await authApi.login(data))
    }

    const logout = async () => {
        await authApi.logout()
        setUser(null)
    }

    /*
    Permite pasar los elementos hijos las propiedades de 'value'
    */
    return (
        <AuthContext.Provider value={{ user, loading, register, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}