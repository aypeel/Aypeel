"""Backend tests for Subscription Tracker."""
import os, uuid, io, pytest, requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://subscription-shield-10.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def fresh_user():
    email = f"TEST_{uuid.uuid4().hex[:8]}@test.com"
    pw = "secret123"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": pw, "name": "TestUser"}, timeout=30)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": pw, "token": data["token"], "user": data["user"]}


@pytest.fixture
def auth_headers(fresh_user):
    return {"Authorization": f"Bearer {fresh_user['token']}"}


# ----- Auth -----
def test_register_login_me(fresh_user):
    r = requests.post(f"{API}/auth/login", json={"email": fresh_user["email"], "password": fresh_user["password"]}, timeout=15)
    assert r.status_code == 200
    token = r.json()["token"]
    me = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"}, timeout=15)
    assert me.status_code == 200
    assert me.json()["email"] == fresh_user["email"].lower()


def test_login_invalid():
    r = requests.post(f"{API}/auth/login", json={"email": "noone@x.com", "password": "x"}, timeout=15)
    assert r.status_code == 401


def test_me_unauth():
    assert requests.get(f"{API}/auth/me", timeout=15).status_code == 401


# ----- Subscriptions CRUD -----
def test_subscriptions_crud(auth_headers):
    payload = {"name": "Netflix", "amount": 15.99, "billing_cycle": "monthly", "category": "Streaming"}
    r = requests.post(f"{API}/subscriptions", json=payload, headers=auth_headers, timeout=15)
    assert r.status_code == 200, r.text
    sub = r.json()
    sid = sub["id"]
    assert sub["name"] == "Netflix" and sub["status"] == "active"

    r = requests.get(f"{API}/subscriptions", headers=auth_headers, timeout=15)
    assert r.status_code == 200 and any(s["id"] == sid for s in r.json())

    r = requests.patch(f"{API}/subscriptions/{sid}", json={**payload, "amount": 19.99}, headers=auth_headers, timeout=15)
    assert r.status_code == 200 and r.json()["amount"] == 19.99

    r = requests.patch(f"{API}/subscriptions/{sid}/status", json={"status": "paused"}, headers=auth_headers, timeout=15)
    assert r.status_code == 200 and r.json()["status"] == "paused"

    r = requests.patch(f"{API}/subscriptions/{sid}/status", json={"status": "cancelled"}, headers=auth_headers, timeout=15)
    assert r.status_code == 200 and r.json()["status"] == "cancelled"

    r = requests.delete(f"{API}/subscriptions/{sid}", headers=auth_headers, timeout=15)
    assert r.status_code == 200


def test_summary(auth_headers):
    requests.post(f"{API}/subscriptions", json={"name": "S1", "amount": 10, "billing_cycle": "monthly"}, headers=auth_headers, timeout=15)
    requests.post(f"{API}/subscriptions", json={"name": "S2", "amount": 120, "billing_cycle": "yearly"}, headers=auth_headers, timeout=15)
    r = requests.get(f"{API}/subscriptions/summary", headers=auth_headers, timeout=15)
    assert r.status_code == 200
    d = r.json()
    for k in ("monthly_total", "yearly_total", "active_count", "total_count"):
        assert k in d
    assert d["active_count"] >= 2


def test_free_plan_limit():
    # New user, fill 5 subs, expect 6th to 403
    email = f"TEST_{uuid.uuid4().hex[:8]}@test.com"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "secret123", "name": "Limit"}, timeout=15)
    tok = r.json()["token"]
    h = {"Authorization": f"Bearer {tok}"}
    for i in range(5):
        rr = requests.post(f"{API}/subscriptions", json={"name": f"S{i}", "amount": 5, "billing_cycle": "monthly"}, headers=h, timeout=15)
        assert rr.status_code == 200, rr.text
    r6 = requests.post(f"{API}/subscriptions", json={"name": "S6", "amount": 5, "billing_cycle": "monthly"}, headers=h, timeout=15)
    assert r6.status_code == 403


def test_bulk_add_within_limit():
    email = f"TEST_{uuid.uuid4().hex[:8]}@test.com"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "secret123", "name": "Bulk"}, timeout=15)
    tok = r.json()["token"]
    h = {"Authorization": f"Bearer {tok}"}
    items = [{"name": f"B{i}", "amount": 3, "billing_cycle": "monthly"} for i in range(3)]
    r = requests.post(f"{API}/subscriptions/bulk-add", json=items, headers=h, timeout=15)
    assert r.status_code == 200 and r.json()["count"] == 3


# ----- Scan statement -----
def test_scan_statement_csv(auth_headers):
    csv = b"Date,Description,Amount\n2026-01-15,Netflix,-15.99\n2025-12-15,Netflix,-15.99\n2025-11-15,Netflix,-15.99\n"
    files = {"file": ("statement.csv", io.BytesIO(csv), "text/csv")}
    r = requests.post(f"{API}/scan/statement", files=files, headers=auth_headers, timeout=90)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "detected" in d and isinstance(d["detected"], list)


# ----- Donate -----
def test_donate_config():
    r = requests.get(f"{API}/donate/config", timeout=15)
    assert r.status_code == 200
    d = r.json()
    for k in ("paypal_link", "cashapp_tag", "stripe_enabled"):
        assert k in d


def test_donate_checkout_creates_tx():
    r = requests.post(f"{API}/donate/checkout", json={"amount": 5.0, "origin_url": BASE_URL, "name": "Tester"}, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "url" in d and "stripe.com" in d["url"]
    sid = d["session_id"]
    s = requests.get(f"{API}/payments/status/{sid}", timeout=30)
    assert s.status_code == 200
    assert s.json()["status"] in ("open", "pending", "complete")


# ----- Premium -----
def test_premium_checkout_requires_auth():
    r = requests.post(f"{API}/premium/checkout", json={"origin_url": BASE_URL}, timeout=15)
    assert r.status_code == 401


def test_premium_checkout_authed(auth_headers):
    r = requests.post(f"{API}/premium/checkout", json={"origin_url": BASE_URL}, headers=auth_headers, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "stripe.com" in d["url"]
