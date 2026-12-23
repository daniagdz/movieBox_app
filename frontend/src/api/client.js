function getCookie(name) {
    const cookies = document.cookie.split(';')

    const found = cookies.find(cookie => cookie.trim().startsWith(name + '='))
    if (!found) {
        return null
    }

    const value = found.trim().slice(name.length + 1)
    return decodeURIComponent(value)
}

/*
centralizacion de errores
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
        if (response.status === 401 || response.status === 419) {
            window.dispatchEvent(new Event('session-expired'))
        }
        
        const error = new Error(data?.message || 'Ocurrió un error inesperado')
        error.status = response.status
        error.errors = data?.errors || {} // <- errores de validación, campo por campo (422)
        throw error
    }

    return data

}