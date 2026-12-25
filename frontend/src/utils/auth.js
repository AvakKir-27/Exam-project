// Общие функции для работы с авторизацией в localStorage.
// Вынесено, чтобы не дублировать logout в каждой странице.

export const logout = (navigate) => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('fio')
    navigate('/login')
}

export const getToken = () => localStorage.getItem('token')
export const getRole = () => localStorage.getItem('role')
export const getFio = () => localStorage.getItem('fio')
export const isAdmin = () => getRole() === '1'
export const isStaff = () => ['1', '2'].includes(getRole())