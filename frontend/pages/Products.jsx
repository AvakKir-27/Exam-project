import { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import NoticeModal from '../components/NoticeModal'
import { logout, getToken, getFio, isAdmin, isStaff } from '../src/utils/auth'
import './Products.css'

export default function Products() {
    const [products, setProducts] = useState([])
    const [suppliers, setSuppliers] = useState([])
    const [sort, setSort] = useState('name_asc')
    const [search, setSearch] = useState('')
    const [supplierId, setSupplierId] = useState('')
    const [modal, setModal] = useState(null)
    const navigate = useNavigate()

    const [field, order] = sort.split('_')
    const token = getToken()
    const fio = getFio()
    const admin = isAdmin()
    const staff = isStaff() // админ или менеджер

    useEffect(() => { document.title = 'Список товаров' }, [])

    // Справочник поставщиков нужен только для фильтра (staff).
    useEffect(() => {
        if (!staff || !token) return
        axios.get('/api/products/lookups', { headers: { token } })
            .then((r) => setSuppliers(r.data.suppliers))
            .catch((e) => {
                if (e.response?.status === 401) {
                    setModal({
                        type: 'warning', title: 'Сессия истекла', message: 'Войдите заново.',
                        confirmText: 'Войти', onConfirm: () => logout(navigate)
                    })
                } else {
                    setModal({
                        type: 'error', title: 'Ошибка',
                        message: e.response?.data?.detail || 'Не удалось загрузить поставщиков.'
                    })
                }
            })
    }, [staff, token])

    // Список товаров. Бэк сам решает, применять ли сортировку (гость/клиент получают name asc).
    useEffect(() => {
        axios.get('/api/products/', {
            params: { field, order },
            headers: token ? { token } : {}
        })
            .then((r) => setProducts(r.data))
            .catch((e) => setModal({
                type: 'error', title: 'Ошибка',
                message: e.response?.data?.detail || 'Ошибка при получении товаров.'
            }))
    }, [sort, token])

    // Поиск и фильтр по поставщику — только на клиенте, только для staff.
    const visible = staff ? products.filter((p) => {
        if (supplierId && String(p.supplier_id) !== supplierId) return false
        if (!search.trim()) return true
        const hay = `${p.article} ${p.name} ${p.description} ${p.category} ${p.producer} ${p.supplier} ${p.unit}`.toLowerCase()
        return search.toLowerCase().trim().split(/\s+/).every((w) => hay.includes(w))
    }) : products

    return (
        <div className="page">
            <header>
                <h1>Список товаров</h1>
                <div className="header-user">
                    <span>{token ? (fio || 'Пользователь') : 'Гость'}</span>
                    <button type="button" onClick={() => logout(navigate)}>Выйти</button>
                </div>
            </header>

            {staff && (
                <div className="toolbar">
                    <div className="toolbar-group">
                        <button type="button" onClick={() => navigate('/orders')}>Заказы</button>
                        {admin && <button type="button" onClick={() => navigate('/products/new')}>Добавить товар</button>}
                    </div>
                    <div className="toolbar-group">
                        <input type="text" placeholder="Поиск..." value={search} onChange={(e) => setSearch(e.target.value)} />
                        <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                            <option value="">Все поставщики</option>
                            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <select value={sort} onChange={(e) => setSort(e.target.value)}>
                            <option value="name_asc">С начала алфавита</option>
                            <option value="name_desc">С конца алфавита</option>
                            <option value="price_asc">Цена: сначала меньше</option>
                            <option value="price_desc">Цена: сначала больше</option>
                            <option value="amount_asc">Количество: по возрастанию</option>
                            <option value="amount_desc">Количество: по убыванию</option>
                        </select>
                    </div>
                </div>
            )}

            <div>
                {visible.length === 0 ? <p>Товары не найдены.</p> : visible.map((product) => (
                    <ProductCard
                        key={product.article}
                        product={product}
                        onClick={admin ? () => navigate(`/products/${encodeURIComponent(product.article)}`) : undefined}
                    />
                ))}
            </div>
            <NoticeModal modal={modal} onClose={() => setModal(null)} />
        </div>
    )
}