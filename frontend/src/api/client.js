function getCookie(name) {
    const cookies = document.cookie.split(';')

    const found = cookies.find(cookie => cookie.trim().startsWith(name + '='))
    if (!found) {
        return null
    }

    const value = found.slice('=')[1]
    return decodeURIComponent(value)
}

/*
adaptas esa función request para que devuelva los errores estructurados 
(como hacías en Next.js con el 400 de validación), te puedes ahorrar 
el 80% del código de tus archivos de servicios
*/
export async function request(path, { method = 'GET', body, signal } = {}) {
    const response = await fetch(path, {
        method,
        signal, // señal para cancelar la peticion http -> usada en el search para peliculas
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            ...(body && { 'Content-Type': 'application/json' }),
            ...(method !== 'GET' && { 'X-XSRF-TOKEN': getCookie('XSRF-TOKEN') }),
        },
        body: body ? JSON.stringify(body) : undefined,
    })

    const data = response.status === 204 ? null : await response.json().catch(() => null)

    if (!response.ok) {
        const error = new Error(data?.message || 'Ocurrió un error en el servidor')
        error.status = response.status
        error.errors = data?.errors || {} // <- errores de validación, campo por campo (422)
        throw error
    }

    return data

}