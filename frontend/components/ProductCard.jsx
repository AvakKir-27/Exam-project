import { useState, useEffect } from 'react'
import '../components/ProductCard.css'
import placeholder from '../src/assets/picture.png'
export default function ProductCard({product}) {
    const {
      category,
      name,
      description,
      producer,
      supplier,
      price,
      unit,
      amount,
      image,
      discount
    } = product
    const [imgFailed, setImgFailed] = useState(false)


    const imageUrl = image ? `/api/images/${image}` : null
    const src = !imageUrl || imgFailed ? placeholder : imageUrl

    useEffect(() => {
        setImgFailed(false)
    }, [imageUrl])

    const handleError = (e) => {
        if(e.currentTarget.src === new URL(placeholder, window.location.href).href) {
            e.currentTarget.onError = null
            return
        }
        setImgFailed(true)
    }

    //В случае если размер скидки превышает 15%, в качестве фона необходимо применить цвет #2E8B57
    const bigDiscount = Number(discount) > 15
    const discountClass = "product-card"

    //Если у товара снижена цена, то основная цена должна быть перечеркнута, цвет
    //шрифта красный и рядом с ней указана итоговая цена, цвет шрифта черный.
    const hasDiscount = Number(discount) > 0
    const finalPrice = Number(discount) ? Number(price) * (1 - Number(discount) / 100) : null


    return (
      <div className={bigDiscount ? discountClass + " product-card-big-discount" : discountClass}>
        <div id="photo">
            {imageUrl ? (
            <img src={src} alt='Фото товара' className='product-card-image' onError={handleError}></img>) : 
            (<img src={placeholder} alt='Фото товара' className='product-card-image'></img>)
            }
        </div>
        <div id="description" className='product-card-info'>
          <p className='product-card-title'>{category} | {name}</p>
          <p>Описание товара: {description}</p>
          <p>Производитель: {producer}</p>
          <p>Поставщик: {supplier}</p>
          {hasDiscount ? 
          <>
            <p>Цена: <s>{price}</s> {finalPrice}</p>
          </>
          :
          <p>Цена: {price}</p>
            }
          <p>Единица измерения: {unit}</p>
          <p>Количество на складе: {amount}</p>
        </div>
        <div id="discount" className=''>
            <div>
                <p>Действующая скидка</p>
                <p>{discount}%</p>
            </div>
        </div>
      </div>
    )
  }