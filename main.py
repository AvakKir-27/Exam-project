from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from src.controllers.products import router as products_router
from src.controllers.auth import router as auth_router
from src.controllers.orders import router as orders_router

app = FastAPI(
    title="Shoe Store API",
    description="API для онлайн-магазина ООО «Обувь»",
    version="1.0.0",
)

# Каталог для изображений товаров. Создаём, чтобы не падать при первом запуске.
imagesDir = Path("src/static/images")
imagesDir.mkdir(parents=True, exist_ok=True)
app.mount("/api/images", StaticFiles(directory=str(imagesDir)), name="images")

# Разрешаем запросы с dev-сервера Vite.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products_router)
app.include_router(auth_router)
app.include_router(orders_router)


@app.get("/api/")
async def root():
    """Проверка живости API."""
    return {"message": "Это API для онлайн-магазина"}


def main():
    # reload=True — для разработки; на защите можно выключить.
    uvicorn.run("main:app", host="0.0.0.0", port=8002, reload=True)


if __name__ == "__main__":
    main()