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
                            <span className={styles.userLink}>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="lucide lucide-circle-user-round preview-icon"
                                >
                                    <path d="M17.925 20.056a6 6 0 0 0-11.851.001" />
                                    <circle cx="12" cy="11" r="4" />
                                    <circle cx="12" cy="12" r="10" />
                                </svg>
                                {user.name}
                            </span>
                        </NavLink>
                        <button onClick={logout}>Cerrar sesión</button>
                    </div>
                </div>
            </header>

            <main className="container">
                <Outlet />
            </main>

            <footer className={styles.footer}>
                <p>
                    Esta aplicación usa TMDB y las API de TMDB, pero no está
                    avalada, certificada ni aprobada por TMDB.
                </p>
            </footer>
        </>
    )
}