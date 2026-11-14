import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user, logout } = useAuth()

  return (
    <>
      <h1>Hola, {user.name}</h1>
      <p>ES PROVISIONAL :P</p>
      <button onClick={logout}>Cerrar sesión</button>
    </>
  )
}