import {request} from './client'

/*
En este archivo vinculamos los componentes de React con las rutas que
    autentican en Laravel-Sanctum

Un componente usa una de las funciones de auth, estas se conectan 
por el proxy de vite.config, y dependiendo de si es api o sanctum 
se ejecuta uno de las definiciones de proxy. 
El proxy ahora se conecta con el archivo api.php, y ahi se conecta 
a la ruta concreta.

Ahora bien, entiedo que deben usarse de forma conjunta, 
porque para entrar al grupo necesitas la cookie, definido en el 
middleware como ('auth::sanctum), siendo esto lo que valida 
internamente que existe una cookie asociada, en el caso de 
la request a /api/user, a un user concreto
    -> las funciones corresponden a un endpoint determinado
*/

export const fetchCsrCookie = () => request('/sanctum/csrf-cookie')
export const fetchUser = () => request('/api/user')

export const register = (data) => request('/api/register', 
                                    {method:'POST', body: data})

export const login = (data) => request('/api/login', 
                                    {method:'POST', body: data})

export const logout = (data) => request('/api/logout', {method:'POST'})                                    