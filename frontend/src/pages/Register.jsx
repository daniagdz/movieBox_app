import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
    const { register } = useAuth()
    const navigate = useNavigate()
    const [form, setForm] = useState({ name: '', email: '', password: '' })
    const [errors, setErrors] = useState({})
    const [submitting, setSubmitting] = useState(false)

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setErrors({})
        setSubmitting(true)

        try{
            await register(form)
            navigate('/')
        
        }catch(err){
            /*
            Cuand se produce un error inesperado / no defindio, laravel envia 'errors' como undefined
                y envia en el JSON una propiedad 'message' con un valor asociado
                    -> se lo asignamos a un objeto 'general' -> en errores concretos descritos (mail, name...) si hay un message asociado 
            */
            setErrors(err.errors && Object.keys(err.errors).length
                                ? err.errors : {general: [err.message] })
        
        }finally{
            setSubmitting(false)
        }
    }

    return (
    <form onSubmit={handleSubmit}>
      <h1>Crear cuenta</h1>

      <input name="name" placeholder="Nombre"
        value={form.name} onChange={handleChange} required />
      {errors.name && <p role="alert">{errors.name[0]}</p>}

      <input name="email" type="email" placeholder="Email"
        value={form.email} onChange={handleChange} required />
      {errors.email && <p role="alert">{errors.email[0]}</p>}

      <input name="password" type="password" placeholder="Contraseña (mín. 8)"
        value={form.password} onChange={handleChange} required />
      {errors.password && <p role="alert">{errors.password[0]}</p>}

      {errors.general && <p role="alert">{errors.general[0]}</p>}

      <button disabled={submitting}>Registrarme</button>
      <p>¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
    </form>
  )
} 