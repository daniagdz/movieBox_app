import { useAuth } from '../context/AuthContext'
import {Link} from 'react-router-dom'

export default function Home() {
  const { user, logout } = useAuth()

  return (
    <>
      <h1>Hola, {user.name}</h1>
      <p>ES PROVISIONAL :P</p>
    </>
  )
}