import { useState } from "react";
import axios from 'axios';
import {useNavigate} from 'react-router-dom'
import '../pages/Login.css'

export default function Login() {
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        try{
            const res = await axios.post('api/auth', {login, password})
            localStorage.setItem('token', res.data.token)
            localStorage.setItem('role', res.data.token)
            navigate('/products')
        } catch(err) {
            setError(err.response?.data?.detail || 'Неверный логин или пароль')
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h2>Авторизация</h2>
            <input
                placeholder="Логин"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
            >
            </input>
            <input
                type="password"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
            >
            </input>
            <button type="submit">Войти</button>
            { error && <p>{error}</p>}
        </form>
    )
}