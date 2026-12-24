from fastapi import APIRouter, Query, Header
from db import getConnection
from typing import Literal
from src.controllers.auth import checkToken

router = APIRouter(prefix="/api/products", tags=["products"])

# Получить список всех продуктов
@router.get("/")
async def get_products(field: Literal["name", "price"]=Query("name"), 
                       order: Literal["asc", "desc"]=Query("asc"),
                       token: str=Header(None)):
    role = checkToken(token)
    if role != 3:
        return getData(field, order)
    else: 
        return getData()


def getData(field: str, order: str):
    conn = getConnection()
    try:
        cursor = conn.cursor(as_dict=True)
        cursor.execute(f"""
            select p.image, p.name, category.name as 'category', p.price, 
            p.description, producer.name as 'producer', supplier.name as 'supplier',
            units.value, p.amount, p.discount
            from products p
            join units on units.id = p.unit_id
            join supplier on supplier.id = p.supplier_id
            join producer on producer.id = p.producer_id
            join category on category.id = p.category_id
            order by {field} {order.upper()}""")
        return cursor.fetchall()
    finally:
        conn.close()