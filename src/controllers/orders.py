from datetime import date

import pymssql
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from db import getConnection
from src.controllers.auth import Role, requireRole

router = APIRouter(prefix="/api/orders", tags=["orders"])


class OrderRequest(BaseModel):
    order_number: int | None = None
    order_date: date
    delivery_date: date | None = None
    dp_id: int | None = None
    status_id: int


def is_identity(cur) -> bool:
    """True, если orders.order_number — IDENTITY-колонка в MSSQL.
    От этого зависит, как вставлять новый заказ (OUTPUT INSERTED или явный номер)."""
    cur.execute("""
        SELECT is_identity
        FROM sys.columns
        WHERE object_id = OBJECT_ID('orders')
          AND name = 'order_number'
    """)
    row = cur.fetchone()
    return bool(row and row["is_identity"])


@router.get("/lookups")
async def get_order_lookups(token: str = Header(None)):
    """Справочники и признак IDENTITY для формы заказа. Админ + менеджер."""
    requireRole(token, [Role.Administrator.value, Role.Manager.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute("SELECT id, name FROM status ORDER BY name")
        statuses = cur.fetchall()
        cur.execute("SELECT id, address FROM delivery_points ORDER BY address")
        dps = cur.fetchall()
        return {"statuses": statuses, "delivery_points": dps, "is_id": is_identity(cur)}
    finally:
        conn.close()


@router.get("/")
async def get_orders(token: str = Header(None)):
    """Список заказов с адресом ПВЗ и названием статуса. Админ + менеджер."""
    requireRole(token, [Role.Administrator.value, Role.Manager.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute("""
            SELECT o.order_number, o.order_date, o.delivery_date, o.dp_id,
                   dp.address AS delivery_address, o.status_id, s.name AS status
            FROM orders o
            JOIN status s ON s.id = o.status_id
            LEFT JOIN delivery_points dp ON dp.id = o.dp_id
            ORDER BY o.order_date DESC, o.order_number DESC
        """)
        return cur.fetchall()
    finally:
        conn.close()


@router.get("/{order_number}")
async def get_order(order_number: int, token: str = Header(None)):
    """Один заказ. Только админ — для формы редактирования."""
    requireRole(token, [Role.Administrator.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute(
            "SELECT order_number, order_date, delivery_date, dp_id, status_id "
            "FROM orders WHERE order_number = %s",
            (order_number,),
        )
        row = cur.fetchone()
        if not row:
            raise HTTPException(404, "Заказ не найден.")
        return row
    finally:
        conn.close()


@router.post("/", status_code=201)
async def create_order(body: OrderRequest, token: str = Header(None)):
    requireRole(token, [Role.Administrator.value])
    if body.delivery_date and body.delivery_date < body.order_date:
        raise HTTPException(400, "Дата доставки не может быть раньше даты заказа.")

    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)

        # client_id и code в БД NOT NULL, а форма их не передаёт — подставляем дефолты.
        cur.execute("SELECT TOP 1 id FROM users WHERE role_id = 3 ORDER BY id")
        row = cur.fetchone()
        if not row:
            raise HTTPException(400, "В БД нет клиентов — некому привязать заказ.")
        client_id = row["id"]

        cur.execute("SELECT ISNULL(MAX(code), 800) + 1 AS n FROM orders")
        code = cur.fetchone()["n"]

        if is_identity(cur):
            cur.execute(
                """
                INSERT INTO orders (order_date, delivery_date, dp_id, client_id, code, status_id)
                OUTPUT INSERTED.order_number
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (body.order_date, body.delivery_date, body.dp_id,
                 client_id, code, body.status_id),
            )
            num = cur.fetchone()["order_number"]
        else:
            if body.order_number is not None and body.order_number <= 0:
                raise HTTPException(400, "Номер заказа должен быть больше 0.")
            num = body.order_number
            if num is None:
                cur.execute("SELECT ISNULL(MAX(order_number), 0) + 1 AS n FROM orders")
                num = cur.fetchone()["n"]
            cur.execute(
                """
                INSERT INTO orders (order_number, order_date, delivery_date, dp_id,
                                    client_id, code, status_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (num, body.order_date, body.delivery_date, body.dp_id,
                 client_id, code, body.status_id),
            )
        conn.commit()
        return {"order_number": num}
    except pymssql.IntegrityError:
        conn.rollback()
        raise HTTPException(400, "Не удалось создать заказ. Проверьте номер, статус и пункт выдачи.")
    finally:
        conn.close()


@router.put("/{order_number}")
async def update_order(order_number: int, body: OrderRequest, token: str = Header(None)):
    """Редактирование заказа. Только админ."""
    requireRole(token, [Role.Administrator.value])
    if body.delivery_date and body.delivery_date < body.order_date:
        raise HTTPException(400, "Дата доставки не может быть раньше даты заказа.")

    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute(
            """
            UPDATE orders SET order_date=%s, delivery_date=%s, dp_id=%s, status_id=%s
            WHERE order_number = %s
            """,
            (body.order_date, body.delivery_date, body.dp_id, body.status_id, order_number),
        )
        if cur.rowcount == 0:
            raise HTTPException(404, "Заказ не найден.")
        conn.commit()
        return {"order_number": order_number}
    except pymssql.IntegrityError:
        conn.rollback()
        raise HTTPException(400, "Проверьте статус и пункт выдачи.")
    finally:
        conn.close()


@router.delete("/{order_number}")
async def delete_order(order_number: int, token: str = Header(None)):
    """Удаление заказа вместе с позициями. Только админ."""
    requireRole(token, [Role.Administrator.value])
    conn = getConnection()
    try:
        cur = conn.cursor(as_dict=True)
        cur.execute("DELETE FROM order_items WHERE order_number = %s", (order_number,))
        cur.execute("DELETE FROM orders WHERE order_number = %s", (order_number,))
        if cur.rowcount == 0:
            conn.rollback()
            raise HTTPException(404, "Заказ не найден.")
        conn.commit()
        return {"deleted": True}
    finally:
        conn.close()