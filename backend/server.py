"""
Subscription Tracker — Backend
FastAPI + MongoDB + Emergent Google Auth + JWT email/password + Stripe + AI bank statement parsing.
"""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File, Header, Cookie, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from pathlib import Path
import os
import uuid
import logging
import bcrypt
import jwt
import json
import re
import tempfile
import requests

from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionRequest, CheckoutSessionResponse, CheckoutStatusResponse
)

# -------------------- Setup --------------------
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("subtracker")

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "")
JWT_SECRET = os.environ.get("JWT_SECRET", "secret")
JWT_ALG = os.environ.get("JWT_ALGORITHM", "HS256")
JWT_EXP_DAYS = int(os.environ.get("JWT_EXP_DAYS", "7"))
PAYPAL_LINK = os.environ.get("DONATION_PAYPAL_LINK", "")
CASHAPP_TAG = os.environ.get("DONATION_CASHAPP_TAG", "")
PREMIUM_PRICE_USD = float(os.environ.get("PREMIUM_PRICE_USD", "4.99"))

app = FastAPI(title="Subscription Tracker API")
api = APIRouter(prefix="/api")

# -------------------- Models --------------------
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: EmailStr
    name: str
    picture: Optional[str] = None
    auth_provider: str = "email"  # "email" or "google"
    is_premium: bool = False
    premium_until: Optional[str] = None
    created_at: str

class RegisterReq(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginReq(BaseModel):
    email: EmailStr
    password: str

class SubscriptionIn(BaseModel):
    name: str
    amount: float
    currency: str = "USD"
    billing_cycle: str = "monthly"  # monthly / yearly / weekly
    next_charge_date: Optional[str] = None
    category: Optional[str] = "Other"
    card_last4: Optional[str] = None
    cancel_url: Optional[str] = None
    notes: Optional[str] = None

class Subscription(SubscriptionIn):
    id: str
    user_id: str
    status: str = "active"  # active / paused / cancelled
    detected_from: str = "manual"  # manual / statement
    created_at: str

class StatusUpdate(BaseModel):
    status: str  # active / paused / cancelled

class DonationReq(BaseModel):
    amount: float
    origin_url: str
    name: Optional[str] = None
    message: Optional[str] = None

class CheckoutReq(BaseModel):
    origin_url: str

# -------------------- Helpers --------------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def make_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

async def _extract_token(authorization: Optional[str], session_token: Optional[str], auth_token: Optional[str]) -> Optional[str]:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    return auth_token or session_token


async def _resolve_jwt_user(token: str) -> Optional[User]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        return None
    uid = payload.get("sub")
    if not uid:
        return None
    doc = await db.users.find_one({"user_id": uid}, {"_id": 0})
    return User(**doc) if doc else None


def _normalize_expiry(exp: Any) -> Optional[datetime]:
    if not exp:
        return None
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    return exp


async def _resolve_session_user(token: str) -> Optional[User]:
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        return None
    exp = _normalize_expiry(sess.get("expires_at"))
    if exp and exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    doc = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})
    return User(**doc) if doc else None


async def get_current_user(
    authorization: Optional[str] = Header(None),
    session_token: Optional[str] = Cookie(None),
    auth_token: Optional[str] = Cookie(None),
) -> User:
    """Accepts JWT (Bearer header or auth_token cookie) or Emergent session_token cookie."""
    token = await _extract_token(authorization, session_token, auth_token)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    user = await _resolve_jwt_user(token) or await _resolve_session_user(token)
    if user:
        return user
    raise HTTPException(status_code=401, detail="Invalid token")

JWT_COOKIE_MAX_AGE = JWT_EXP_DAYS * 24 * 60 * 60


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="auth_token", value=token,
        httponly=True, secure=True, samesite="none", path="/",
        max_age=JWT_COOKIE_MAX_AGE,
    )


# -------------------- Auth: Email/Password --------------------
@api.post("/auth/register")
async def register(req: RegisterReq, response: Response):
    existing = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": req.email.lower(),
        "name": req.name,
        "picture": None,
        "auth_provider": "email",
        "is_premium": False,
        "premium_until": None,
        "created_at": now_iso(),
        "password_hash": hash_pw(req.password),
    }
    await db.users.insert_one(user_doc)
    token = make_token(user_id)
    _set_auth_cookie(response, token)
    user_doc.pop("password_hash", None)
    return {"token": token, "user": User(**user_doc).model_dump()}

@api.post("/auth/login")
async def login(req: LoginReq, response: Response):
    doc = await db.users.find_one({"email": req.email.lower()})
    if not doc or not doc.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_pw(req.password, doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = make_token(doc["user_id"])
    _set_auth_cookie(response, token)
    doc.pop("password_hash", None)
    doc.pop("_id", None)
    return {"token": token, "user": User(**doc).model_dump()}

# -------------------- Auth: Emergent Google --------------------
# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
@api.post("/auth/google/session")
async def google_session(payload: Dict[str, str], response: Response):
    """Exchange Emergent session_id for our user + cookie."""
    session_id = payload.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")

    r = requests.get(
        "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
        headers={"X-Session-ID": session_id},
        timeout=15,
    )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Emergent session")
    data = r.json()
    email = data["email"].lower()
    name = data.get("name", email.split("@")[0])
    picture = data.get("picture")
    session_token = data["session_token"]

    # Upsert user
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture, "auth_provider": existing.get("auth_provider", "google")}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id, "email": email, "name": name, "picture": picture,
            "auth_provider": "google", "is_premium": False, "premium_until": None,
            "created_at": now_iso(),
        })

    # Store session
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.update_one(
        {"session_token": session_token},
        {"$set": {"user_id": user_id, "session_token": session_token, "expires_at": expires_at.isoformat(), "created_at": now_iso()}},
        upsert=True,
    )

    response.set_cookie(
        key="session_token", value=session_token,
        httponly=True, secure=True, samesite="none", path="/",
        max_age=7 * 24 * 60 * 60,
    )
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": User(**user_doc).model_dump(), "session_token": session_token}

@api.get("/auth/me")
async def me(user: User = Depends(get_current_user)):
    return user.model_dump()

@api.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    response.delete_cookie("auth_token", path="/")
    return {"ok": True}

# -------------------- Subscriptions --------------------
@api.get("/subscriptions", response_model=List[Subscription])
async def list_subs(user: User = Depends(get_current_user)):
    docs = await db.subscriptions.find({"user_id": user.user_id}, {"_id": 0}).to_list(1000)
    return [Subscription(**d) for d in docs]

@api.post("/subscriptions", response_model=Subscription)
async def create_sub(body: SubscriptionIn, user: User = Depends(get_current_user)):
    # Free plan limit
    if not user.is_premium:
        count = await db.subscriptions.count_documents({"user_id": user.user_id})
        if count >= 5:
            raise HTTPException(status_code=403, detail="Free plan limited to 5 subscriptions. Upgrade to Premium for unlimited.")
    sub = Subscription(
        id=f"sub_{uuid.uuid4().hex[:12]}",
        user_id=user.user_id,
        status="active",
        detected_from="manual",
        created_at=now_iso(),
        **body.model_dump(),
    )
    await db.subscriptions.insert_one(sub.model_dump())
    return sub

@api.patch("/subscriptions/{sub_id}", response_model=Subscription)
async def update_sub(sub_id: str, body: SubscriptionIn, user: User = Depends(get_current_user)):
    res = await db.subscriptions.update_one(
        {"id": sub_id, "user_id": user.user_id},
        {"$set": body.model_dump()},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Subscription not found")
    doc = await db.subscriptions.find_one({"id": sub_id}, {"_id": 0})
    return Subscription(**doc)

@api.patch("/subscriptions/{sub_id}/status", response_model=Subscription)
async def update_status(sub_id: str, body: StatusUpdate, user: User = Depends(get_current_user)):
    if body.status not in ("active", "paused", "cancelled"):
        raise HTTPException(400, "Invalid status")
    res = await db.subscriptions.update_one(
        {"id": sub_id, "user_id": user.user_id},
        {"$set": {"status": body.status}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Subscription not found")
    doc = await db.subscriptions.find_one({"id": sub_id}, {"_id": 0})
    return Subscription(**doc)

@api.delete("/subscriptions/{sub_id}")
async def delete_sub(sub_id: str, user: User = Depends(get_current_user)):
    res = await db.subscriptions.delete_one({"id": sub_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Subscription not found")
    return {"ok": True}

@api.get("/subscriptions/summary")
async def summary(user: User = Depends(get_current_user)):
    docs = await db.subscriptions.find({"user_id": user.user_id}, {"_id": 0}).to_list(1000)
    monthly_total = 0.0
    yearly_total = 0.0
    active = 0
    for d in docs:
        if d.get("status") != "active":
            continue
        active += 1
        amt = float(d.get("amount", 0))
        cycle = d.get("billing_cycle", "monthly")
        if cycle == "monthly":
            monthly_total += amt
            yearly_total += amt * 12
        elif cycle == "yearly":
            yearly_total += amt
            monthly_total += amt / 12
        elif cycle == "weekly":
            monthly_total += amt * 4.33
            yearly_total += amt * 52
    return {
        "monthly_total": round(monthly_total, 2),
        "yearly_total": round(yearly_total, 2),
        "active_count": active,
        "total_count": len(docs),
    }

# -------------------- Bank Statement AI Scan --------------------
CANCEL_URL_HINTS = {
    "netflix": "https://www.netflix.com/cancelplan",
    "spotify": "https://www.spotify.com/account/subscription/",
    "hulu": "https://www.hulu.com/account",
    "disney": "https://www.disneyplus.com/account/subscription",
    "amazon prime": "https://www.amazon.com/gp/help/customer/display.html?nodeId=GVTYBNLPVRQA8GP3",
    "apple": "https://support.apple.com/en-us/HT202039",
    "youtube": "https://www.youtube.com/paid_memberships",
    "hbo": "https://help.hbomax.com/us/Answer/Detail/000001143",
    "adobe": "https://helpx.adobe.com/manage-account/using/cancel-subscription.html",
    "microsoft": "https://account.microsoft.com/services/",
    "google": "https://payments.google.com/",
}

def guess_cancel_url(name: str) -> Optional[str]:
    n = name.lower()
    for k, v in CANCEL_URL_HINTS.items():
        if k in n:
            return v
    return None

MIME_MAP = {"pdf": "application/pdf", "csv": "text/csv", "txt": "text/plain"}
MAX_STATEMENT_BYTES = 10 * 1024 * 1024
SCAN_SYSTEM_PROMPT = (
    "You are a financial assistant. Extract RECURRING SUBSCRIPTION payments from bank/credit statements. "
    "Return ONLY a JSON array (no markdown fences). Each item: "
    '{"name": "...", "amount": 12.99, "currency": "USD", "billing_cycle": "monthly|yearly|weekly", '
    '"last_charge_date": "YYYY-MM-DD", "category": "Streaming|Software|Fitness|News|Music|Cloud|Other"}. '
    "Only include charges that appear AT LEAST TWICE on similar intervals, or are obviously recurring "
    "(Netflix, Spotify, Adobe, etc). Do NOT include one-off purchases like groceries, gas, restaurants. "
    "If nothing recurring found, return []."
)


async def _save_upload_to_tempfile(file: UploadFile) -> tuple[str, str]:
    """Validate + persist upload; return (path, mime). Raises HTTPException on validation errors."""
    ext = (file.filename or "statement").split(".")[-1].lower()
    mime = MIME_MAP.get(ext)
    if not mime:
        raise HTTPException(400, "Only PDF, CSV, or TXT supported")
    data = await file.read()
    if len(data) > MAX_STATEMENT_BYTES:
        raise HTTPException(400, "File too large (max 10MB)")
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}")
    tmp.write(data)
    tmp.close()
    return tmp.name, mime


async def _llm_extract_recurring(path: str, mime: str) -> str:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"scan_{uuid.uuid4().hex[:8]}",
        system_message=SCAN_SYSTEM_PROMPT,
    ).with_model("gemini", "gemini-2.5-flash")
    file_attach = FileContentWithMimeType(file_path=path, mime_type=mime)
    result = await chat.send_message(UserMessage(
        text="Extract all recurring subscription payments from this statement. Respond with JSON array only.",
        file_contents=[file_attach],
    ))
    return result if isinstance(result, str) else str(result)


def _parse_llm_json_array(text: str) -> list:
    cleaned = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.MULTILINE).strip()
    match = re.search(r"\[.*\]", cleaned, re.DOTALL)
    if match:
        cleaned = match.group(0)
    try:
        return json.loads(cleaned)
    except Exception:
        logger.exception("Failed to parse LLM JSON; raw: %s", text[:500])
        return []


@api.post("/scan/statement")
async def scan_statement(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """Upload a PDF/CSV bank statement; use Gemini (supports files) to detect recurring payments."""
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "LLM key not configured")

    path, mime = await _save_upload_to_tempfile(file)
    try:
        raw = await _llm_extract_recurring(path, mime)
        items = _parse_llm_json_array(raw)
        for it in items:
            if not it.get("cancel_url"):
                it["cancel_url"] = guess_cancel_url(it.get("name", ""))
        return {"detected": items, "raw_count": len(items)}
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass

@api.post("/subscriptions/bulk-add")
async def bulk_add(items: List[SubscriptionIn], user: User = Depends(get_current_user)):
    if not user.is_premium:
        count = await db.subscriptions.count_documents({"user_id": user.user_id})
        if count + len(items) > 5:
            raise HTTPException(403, f"Free plan limited to 5 subscriptions. You have {count}.")
    created = []
    for body in items:
        sub = Subscription(
            id=f"sub_{uuid.uuid4().hex[:12]}",
            user_id=user.user_id,
            status="active",
            detected_from="statement",
            created_at=now_iso(),
            **body.model_dump(),
        )
        await db.subscriptions.insert_one(sub.model_dump())
        created.append(sub)
    return {"created": [s.model_dump() for s in created], "count": len(created)}

# -------------------- Donations (Stripe) --------------------
@api.get("/donate/config")
async def donate_config():
    return {
        "paypal_link": PAYPAL_LINK,
        "cashapp_tag": CASHAPP_TAG,
        "stripe_enabled": bool(STRIPE_API_KEY),
    }

@api.post("/donate/checkout")
async def donate_checkout(req: DonationReq, request: Request):
    if not STRIPE_API_KEY:
        raise HTTPException(500, "Stripe not configured")
    amount = float(req.amount)
    if amount < 1.0 or amount > 10000:
        raise HTTPException(400, "Amount must be between $1 and $10000")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    origin = req.origin_url.rstrip("/")
    success_url = f"{origin}/donate/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/donate"
    checkout_request = CheckoutSessionRequest(
        amount=amount, currency="usd",
        success_url=success_url, cancel_url=cancel_url,
        metadata={"type": "donation", "donor_name": req.name or "", "message": req.message or ""},
    )
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    await db.payment_transactions.insert_one({
        "session_id": session.session_id, "type": "donation",
        "amount": amount, "currency": "usd", "status": "pending",
        "payment_status": "unpaid", "donor_name": req.name or "",
        "message": req.message or "", "created_at": now_iso(),
    })
    return {"url": session.url, "session_id": session.session_id}

# -------------------- Premium Subscription (Stripe) --------------------
@api.post("/premium/checkout")
async def premium_checkout(req: CheckoutReq, request: Request, user: User = Depends(get_current_user)):
    if not STRIPE_API_KEY:
        raise HTTPException(500, "Stripe not configured")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    origin = req.origin_url.rstrip("/")
    success_url = f"{origin}/premium/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/premium"
    # Backend-defined price for premium
    checkout_request = CheckoutSessionRequest(
        amount=PREMIUM_PRICE_USD, currency="usd",
        success_url=success_url, cancel_url=cancel_url,
        metadata={"type": "premium", "user_id": user.user_id},
    )
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    await db.payment_transactions.insert_one({
        "session_id": session.session_id, "type": "premium",
        "amount": PREMIUM_PRICE_USD, "currency": "usd", "status": "pending",
        "payment_status": "unpaid", "user_id": user.user_id, "created_at": now_iso(),
    })
    return {"url": session.url, "session_id": session.session_id}

@api.get("/payments/status/{session_id}")
async def payment_status(session_id: str, request: Request):
    tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not tx:
        raise HTTPException(404, "Transaction not found")
    # Already processed? Return cached
    if tx.get("payment_status") == "paid":
        return tx

    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)

    update = {"status": status.status, "payment_status": status.payment_status}
    if status.payment_status == "paid" and tx.get("payment_status") != "paid":
        # Idempotent processing
        if tx.get("type") == "premium" and tx.get("user_id"):
            premium_until = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
            await db.users.update_one(
                {"user_id": tx["user_id"]},
                {"$set": {"is_premium": True, "premium_until": premium_until}},
            )
            update["premium_until"] = premium_until
    await db.payment_transactions.update_one({"session_id": session_id}, {"$set": update})
    tx.update(update)
    return tx

@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    try:
        ev = await stripe_checkout.handle_webhook(body, sig)
    except Exception as e:
        logger.exception("Stripe webhook error: %s", e)
        return JSONResponse({"ok": False}, status_code=400)

    if ev.payment_status == "paid":
        tx = await db.payment_transactions.find_one({"session_id": ev.session_id})
        if tx and tx.get("payment_status") != "paid":
            update = {"status": "complete", "payment_status": "paid"}
            if tx.get("type") == "premium" and tx.get("user_id"):
                premium_until = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
                await db.users.update_one(
                    {"user_id": tx["user_id"]},
                    {"$set": {"is_premium": True, "premium_until": premium_until}},
                )
                update["premium_until"] = premium_until
            await db.payment_transactions.update_one(
                {"session_id": ev.session_id}, {"$set": update}
            )
    return {"ok": True}

# -------------------- Root --------------------
@api.get("/")
async def root():
    return {"app": "Subscription Tracker", "status": "ok"}

app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
