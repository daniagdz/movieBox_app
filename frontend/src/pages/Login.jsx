import { useState } from "react";
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext";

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
        <form onSubmit={handleSubmit}>
            <h1>Iniciar sesión</h1>

            <input name="email" type="email" placeholder="Email"
                value={form.email} onChange={handleChange} required />

            <input name="password" type="password" placeholder="Contraseña"
                value={form.password} onChange={handleChange} required />

            {error && <p role="alert">{error}</p>}

            <button disabled={submitting}>{submitting ? "Entrando..." : "Entrar"}</button>

            <p>¿No tienes cuenta? <Link to="/register">Regístrate</Link></p>
        </form>
    )
}