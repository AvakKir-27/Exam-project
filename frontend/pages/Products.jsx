import {useState, useEffect} from 'react';
import axios from 'axios';
import ProductCard from '../components/ProductCard';

export default function Products() {
    const [products, setProducts] = useState([]);
    const [sort, setSort] = useState("name_asc")
    const [field, order] = sort.split('_')

    const role = localStorage.getItem("role")
    const hasAccess = role == 3 ? false : true

    useEffect(() => {
        axios.get('api/products', {
            params: {field: field, order: order}
        })
        .then(response => {
            setProducts(response.data);
        })
        .catch(error => {
            console.error('Ошибка при получении продуктов:', error);
        });
    }, [sort]);

    return (
        <div>
                <h1>Products Page</h1>
                {hasAccess &&
                <>
                <label >Сортировка</label>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="name_asc">Имя по возрастанию</option>
                    <option value="name_desc">Имя по убыванию</option>
                    <option value="price_asc">Цена по возрастанию</option>
                    <option value="price_desc">Цена по убыванию</option>
                </select>
                </>
                }
                
            <div>
            {products.map((product) => (
                <ProductCard key={product.id} product={product} />
            ))}
            </div>
        </div>
    );
}