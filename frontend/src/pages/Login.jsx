import { useState } from "react";
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext";
import styles from "./Login.module.css";

export default function Login() {
    const { login } = useAuth()
    const navigate = useNavigate()
    const [form, setForm] = useState({ email: '', password: '' })
    const [error, setError] = useState(null)
    const [submitting, setSubmitting] = useState(false)

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        setSubmitting(true)
        try {
            await login(form)
            navigate('/')

        } catch (err) {
            /*
            'errors': lo genera automaticamente laravel cuando se 'validate()' se ejecuta en los
                    diferentes Controllers o en una Form Request
            */
            setError(err.errors?.email?.[0] ?? err.message)

        } finally {
            setSubmitting(false)
        }
    }

     return (
        <main className={styles.auth}>
            <form className={styles.form} onSubmit={handleSubmit}>
                <p className={styles.appName}>MovieBoxApp</p>
                <h1 className={styles.title}>Iniciar sesión</h1>

                <input
                    className={styles.input}
                    name="email"
                    type="email"
                    placeholder="Email"
                    aria-label="Email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                />

                <input
                    className={styles.input}
                    name="password"
                    type="password"
                    placeholder="Contraseña"
                    aria-label="Contraseña"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    required
                />

                {error && <p className={styles.error} role="alert">{error}</p>}

                <button className={styles.submit} disabled={submitting}>
                    {submitting ? "Entrando..." : "Entrar"}
                </button>

                <p className={styles.alt}>
                    ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
                </p>
            </form>
        </main>
    )
}