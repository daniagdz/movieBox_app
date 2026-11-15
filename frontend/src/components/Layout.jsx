import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
    const { user, logout } = useAuth()

    return (
        <>
            <header>
                <nav>
                    <Link to="/">Letterbox</Link>
                    <Link to="/search">Buscar</Link>
                    <Link to="/library">Mi biblioteca</Link>
                    <Link to="/lists">Mis listas</Link>
                </nav>
                <div>
                    <span>{user.name}</span>
                    <button onClick={logout}>Cerrar sesión</button>
                </div>
            </header>

            <main>
                <Outlet />
            </main>
        </>
    )
}