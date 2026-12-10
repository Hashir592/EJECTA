# Project brief (security): OAuth2 password flow, JWT tokens, Argon2 password hashing, user/admin roles. Built on FastAPI's Depends (Lab 12).
"""OAuth2 bearer verification, live roles and Argon2id password hashing."""
from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import Depends, HTTPException, Request
from fastapi.security import OAuth2PasswordBearer

hasher = PasswordHasher()
bearer = OAuth2PasswordBearer(tokenUrl="/token")
TTL = timedelta(minutes=30)
ISSUER = "ejecta-studio"

def verify(hashed, password):
    try:
        return hasher.verify(hashed, password)
    except VerificationError:
        return False

def unauthorized():
    return HTTPException(401, "Sign in to continue.",headers={"WWW-Authenticate":"Bearer"})

def issue(user, secret):
    now = datetime.now(timezone.utc)
    claims = dict(sub=user["_id"], role=user["role"], iat=now, exp=now+TTL, iss=ISSUER)
    return jwt.encode(claims, secret, algorithm="HS256")

def current_user(request: Request, token: str = Depends(bearer)):
    try:
        payload = jwt.decode(token,request.app.state.secret,algorithms=["HS256"],issuer=ISSUER,
            options={"require":["sub","role","exp","iat"]})
    except jwt.InvalidTokenError:
        raise unauthorized()
    user = request.app.state.db.users.find_one({"_id":payload["sub"]},{"password_hash":0})
    if not user or user["role"] != payload["role"]:
        raise unauthorized()
    return user

def admin(user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403,"Administrator access required.")
    return user

