
from fastapi import FastAPI, Depends, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.api.v1.routes.auth import router as auth_router
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.routes.users import router as users_router
from app.api.v1.routes.admin import router as admin_router

def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version="0.1.0",
        docs_url="/docs" if settings.DEBUG else None,
        redoc_url="/redoc" if settings.DEBUG else None,
        openapi_url="/openapi.json" if settings.DEBUG else None,
    )
    @app.exception_handler(RequestValidationError)
    async def validation_error(request, exc):
        # FastAPI validation details can include plaintext input and context.
        details = [
            {key: error[key] for key in ("loc", "type", "msg")}
            for error in exc.errors()
        ]
        return JSONResponse(status_code=422, content={"detail": details})

    for router in (auth_router, users_router, admin_router):
        app.include_router(router, prefix="/api/v1")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CSRF_ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Intent"],
    )
    app.add_api_route("/health", health_check, methods=["GET"])
    return app


def health_check():
    return {"status": "ok"}


app = create_app()
internal_app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@internal_app.get("/health/db")
def database_health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Database unavailable") from None
    return {"status": "ok", "database": "connected"}
