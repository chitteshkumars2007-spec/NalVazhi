import base64
import binascii
import hashlib
import hmac
import json
import os
import re
import secrets
import time

import mysql.connector
from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from mysql.connector.errorcode import ER_DUP_ENTRY
from pydantic import BaseModel, Field, field_validator, model_validator

from backend.database import get_db_connection

app = FastAPI(title="NalVazhi API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

PASSWORD_HASH_ITERATIONS = 600_000
SESSION_COOKIE_NAME = "nalvazhi_session"
SESSION_DURATION_SECONDS = 60 * 60
REMEMBERED_SESSION_DURATION_SECONDS = 30 * 24 * 60 * 60


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request, error: RequestValidationError):
    # Omit submitted input values so invalid password fields are never echoed back.
    safe_errors = [
        {
            "loc": item["loc"],
            "msg": item["msg"],
            "type": item["type"],
        }
        for item in error.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={"detail": safe_errors},
    )


class UserRegistrationRequest(BaseModel):
    """Fields required to create a commuter account."""

    full_name: str = Field(min_length=1, max_length=255)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=6, max_length=1024)
    confirm_password: str = Field(min_length=6, max_length=1024)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Full name cannot be empty.")
        return name

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        email = value.strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise ValueError("Enter a valid email address.")
        return email

    @model_validator(mode="after")
    def passwords_must_match(self) -> "UserRegistrationRequest":
        if self.password != self.confirm_password:
            raise ValueError("Password and confirmation password do not match.")
        return self


class RegisteredUser(BaseModel):
    """Public user details returned after registration."""

    user_id: int
    full_name: str
    email: str


class UserRegistrationResponse(BaseModel):
    message: str
    user: RegisteredUser


class UserLoginRequest(BaseModel):
    """Credentials submitted when an existing user signs in."""

    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=1024)
    remember_me: bool = False

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        email = value.strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise ValueError("Enter a valid email address.")
        return email


class UserLoginResponse(BaseModel):
    message: str
    user: RegisteredUser


def hash_password(password: str) -> str:
    """Hash a password with a fresh random salt using PBKDF2-SHA256."""
    salt = secrets.token_bytes(16)
    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_HASH_ITERATIONS,
    )
    return (
        f"pbkdf2_sha256${PASSWORD_HASH_ITERATIONS}"
        f"${salt.hex()}${password_hash.hex()}"
    )


def verify_password(password: str, encoded_hash: str) -> bool:
    """Check a password against the PBKDF2 hash format used by registration."""
    try:
        algorithm, iteration_text, salt_hex, digest_hex = encoded_hash.split("$")
        iterations = int(iteration_text)
        salt = bytes.fromhex(salt_hex)
        expected_digest = bytes.fromhex(digest_hex)
    except (AttributeError, ValueError):
        return False

    if (
        algorithm != "pbkdf2_sha256"
        or not 100_000 <= iterations <= 1_000_000
        or len(salt) != 16
        or len(expected_digest) != hashlib.sha256().digest_size
    ):
        return False

    actual_digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
    )
    return hmac.compare_digest(actual_digest, expected_digest)


def _session_secret() -> bytes:
    secret = os.getenv("AUTH_SESSION_SECRET")
    if secret is None or len(secret) < 32:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Sign-in is not configured. Set a secure AUTH_SESSION_SECRET.",
        )
    return secret.encode("utf-8")


def _encode_session_token(user_id: int, expires_at: int, secret: bytes) -> str:
    payload = json.dumps(
        {"user_id": user_id, "expires_at": expires_at},
        separators=(",", ":"),
    ).encode("utf-8")
    encoded_payload = base64.urlsafe_b64encode(payload).rstrip(b"=").decode("ascii")
    signature = hmac.new(secret, encoded_payload.encode("ascii"), hashlib.sha256).digest()
    encoded_signature = base64.urlsafe_b64encode(signature).rstrip(b"=").decode("ascii")
    return f"{encoded_payload}.{encoded_signature}"


def _decode_session_token(token: str, secret: bytes) -> int | None:
    try:
        encoded_payload, encoded_signature = token.split(".", 1)
        supplied_signature = base64.urlsafe_b64decode(
            encoded_signature + "=" * (-len(encoded_signature) % 4)
        )
        expected_signature = hmac.new(
            secret,
            encoded_payload.encode("ascii"),
            hashlib.sha256,
        ).digest()
        if not hmac.compare_digest(supplied_signature, expected_signature):
            return None

        payload_bytes = base64.urlsafe_b64decode(
            encoded_payload + "=" * (-len(encoded_payload) % 4)
        )
        payload = json.loads(payload_bytes.decode("utf-8"))
    except (ValueError, TypeError, UnicodeDecodeError, binascii.Error):
        return None

    if not isinstance(payload, dict):
        return None

    user_id = payload.get("user_id")
    expires_at = payload.get("expires_at")
    if (
        type(user_id) is not int
        or user_id < 1
        or type(expires_at) is not int
        or expires_at <= int(time.time())
    ):
        return None
    return user_id


def _fetch_user(query: str, parameters: tuple):
    """Read one user row and release its database resources safely."""
    try:
        connection = get_db_connection()
    except (ConnectionError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        ) from None

    cursor = None
    try:
        cursor = connection.cursor()
        cursor.execute(query, parameters)
        return cursor.fetchone()
    except mysql.connector.Error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        ) from None
    finally:
        try:
            if cursor is not None:
                cursor.close()
        finally:
            connection.close()


DUMMY_PASSWORD_HASH = hash_password(secrets.token_hex(32))


# The root endpoint welcomes visitors and confirms that the backend is running.
@app.get("/")
def read_root():
    return {
        "message": "Welcome to NalVazhi – Your Smart Travel Companion!",
        "application_name": "NalVazhi",
        "status": "running",
    }


# This endpoint can be used to check whether the backend is healthy.
@app.get("/health")
def read_health():
    return {"status": "healthy"}


@app.post(
    "/users/register",
    response_model=UserRegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(user_data: UserRegistrationRequest):
    """Create a user account without storing or returning a plain-text password."""
    try:
        connection = get_db_connection()
    except (ConnectionError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable. Check the database configuration.",
        ) from None

    cursor = None
    try:
        cursor = connection.cursor()
        cursor.execute(
            "SELECT user_id FROM users WHERE email = %s LIMIT 1",
            (user_data.email,),
        )
        if cursor.fetchone() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        password_hash = hash_password(user_data.password)
        cursor.execute(
            """
            INSERT INTO users (full_name, email, password_hash)
            VALUES (%s, %s, %s)
            """,
            (user_data.full_name, user_data.email, password_hash),
        )
        connection.commit()

        return {
            "message": "User registered successfully.",
            "user": {
                "user_id": cursor.lastrowid,
                "full_name": user_data.full_name,
                "email": user_data.email,
            },
        }
    except mysql.connector.IntegrityError as error:
        if error.errno == ER_DUP_ENTRY:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            ) from None
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="A database error occurred while creating the account.",
        ) from None
    except mysql.connector.Error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="A database error occurred while creating the account.",
        ) from None
    finally:
        try:
            if cursor is not None:
                cursor.close()
        finally:
            connection.close()


@app.post("/users/login", response_model=UserLoginResponse)
def login_user(
    user_data: UserLoginRequest,
    request: Request,
    response: Response,
):
    """Verify an existing account and start a signed, HttpOnly cookie session."""
    secret = _session_secret()
    user = _fetch_user(
        """
        SELECT user_id, full_name, email, password_hash
        FROM users
        WHERE email = %s
        LIMIT 1
        """,
        (user_data.email,),
    )

    stored_hash = user[3] if user is not None else DUMMY_PASSWORD_HASH
    password_is_valid = verify_password(user_data.password, stored_hash)
    if user is None or not password_is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="The email or password is incorrect.",
        )

    duration = (
        REMEMBERED_SESSION_DURATION_SECONDS
        if user_data.remember_me
        else SESSION_DURATION_SECONDS
    )
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=_encode_session_token(user[0], int(time.time()) + duration, secret),
        max_age=duration if user_data.remember_me else None,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/",
    )
    return {
        "message": "Signed in successfully.",
        "user": {
            "user_id": user[0],
            "full_name": user[1],
            "email": user[2],
        },
    }


@app.get("/users/me", response_model=RegisteredUser)
def read_current_user(request: Request):
    """Return the public account details associated with the signed-in session."""
    secret = _session_secret()
    token = request.cookies.get(SESSION_COOKIE_NAME)
    user_id = _decode_session_token(token, secret) if token else None
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid sign-in session is required.",
        )

    user = _fetch_user(
        """
        SELECT user_id, full_name, email
        FROM users
        WHERE user_id = %s
        LIMIT 1
        """,
        (user_id,),
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid sign-in session is required.",
        )
    return {"user_id": user[0], "full_name": user[1], "email": user[2]}


@app.post("/users/logout")
def logout_user(request: Request, response: Response):
    """Expire the browser session cookie using the same scope and security flags."""
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=request.url.scheme == "https",
        httponly=True,
        samesite="lax",
    )
    return {"message": "Signed out successfully."}