import pytest

ORIGIN = "http://localhost:4200"
INTENT = {"X-CSRF-Intent": "1"}
VALID = {**INTENT, "Origin": ORIGIN}
PAYLOAD = {"email": "csrf@example.com", "password": "SecureTestPassword2026!"}


@pytest.mark.parametrize("endpoint", ["login", "register"])
@pytest.mark.parametrize("headers", [
    {"Origin": ORIGIN},
    {**VALID, "X-CSRF-Intent": "0"},
    INTENT,
    {**INTENT, "Referer": "invalid"},
    {**VALID, "Origin": "https://other.invalid", "Referer": ORIGIN + "/"},
    {**VALID, "Sec-Fetch-Site": "cross-site"},
])
def test_reject_invalid_csrf(client, endpoint, headers):
    response = client.post(f"/api/v1/auth/{endpoint}", json=PAYLOAD, headers=headers)
    assert response.status_code == 403
    assert response.json()["detail"] == "CSRF validation failed"
    assert "set-cookie" not in response.headers


def test_trusted_referer_fallback(client):
    headers = {**INTENT, "Referer": ORIGIN + "/account"}
    for endpoint, status in [("register", 201), ("login", 200)]:
        response = client.post(f"/api/v1/auth/{endpoint}", json=PAYLOAD, headers=headers)
        assert response.status_code == status
