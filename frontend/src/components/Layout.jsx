import { Link, Outlet, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import SearchBar from './SearchBar'
import styles from './Layout.module.css'

export default function Layout() {
    const { user, logout } = useAuth()

    return (
        <>
            <header className={styles.topbar}>
                <div className={styles.topbar__container}>
                    <Link to="/" className={styles.appName}>MovieBoxApp</Link>

                    <nav className={styles.topbar__nav}>
                        <NavLink to="/library">Mi biblioteca</NavLink>
                        <NavLink to="/lists">Mis listas</NavLink>
                    </nav>

                    <SearchBar />

                    <div className={styles.topbar__user}>
                        <NavLink to="/profile">
                            <span>{user.name}</span>
                        </NavLink>
                        <button onClick={logout}>Cerrar sesión</button>
                    </div>
                </div>
            </header>

            <main className="container">
                <Outlet />
            </main>
        </>
    )
}