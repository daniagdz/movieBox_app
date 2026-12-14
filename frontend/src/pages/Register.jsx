import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import styles from './Register.module.css'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    setForm({ 
      ...form, 
      [e.target.name]: e.target.value 
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setSubmitting(true)

    try {
      await register(form)
      navigate('/')

    } catch (err) {
      /*
      Cuand se produce un error inesperado / no defindio, laravel envia 'errors' como undefined
          y envia en el JSON una propiedad 'message' con un valor asociado
              -> se lo asignamos a un objeto 'general' -> en errores concretos descritos (mail, name...) si hay un message asociado 
      */
      setErrors(err.errors && Object.keys(err.errors).length
        ? err.errors : { general: [err.message] })

    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={styles.auth}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <p className={styles.appName}>MovieBoxApp</p>
        <h1 className={styles.title}>Crear cuenta</h1>

        <input
          className={styles.input}
          name="name"
          type="text"
          placeholder="Nombre"
          aria-label="Nombre"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          required
        />
        {errors.name && (
          <p className={styles.error} role="alert">
            {errors.name[0]}
          </p>
        )}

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
        {errors.email && (
          <p className={styles.error} role="alert">
            {errors.email[0]}
          </p>
        )}

        <input
          className={styles.input}
          name="password"
          type="password"
          placeholder="Contraseña (mín. 8)"
          aria-label="Contraseña"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          required
        />
        {errors.password && (
          <p className={styles.error} role="alert">
            {errors.password[0]}
          </p>
        )}

        {errors.general && (
          <p className={styles.error} role="alert">
            {errors.general[0]}
          </p>
        )}

        <button className={styles.submit} disabled={submitting}>
          {submitting ? "Creando cuenta..." : "Registrarme"}
        </button>

        <p className={styles.alt}>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </form>
    </main>
  )
} 