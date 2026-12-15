"""Acceptance checks for the disposable GitHub Actions Compose stack only."""
import json
import os
import re
import secrets
import subprocess

from playwright.sync_api import expect, sync_playwright

BASE = "https://localhost:8443"
COMPOSE = ["docker", "compose", "--env-file", ".env.stack", "-f", "compose.stack.yaml"]
EMAIL = f"ci-{secrets.token_hex(10)}@example.com"
PASSWORD = secrets.token_urlsafe(24) + "Aa1!"


def command(*args):
    return subprocess.check_output(args, text=True).strip()


def inspect_stack():
    containers = {}
    for name in ("web", "api", "db", "redis"):
        cid = command(*COMPOSE, "ps", "-q", name)
        network = json.loads(command("docker", "inspect", "-f", "{{json .NetworkSettings}}", cid))
        containers[name] = network["Networks"]
        bindings = [x for x in network["Ports"].values() if x]
        if name == "web":
            assert bindings == [[{"HostIp": "127.0.0.1", "HostPort": "8443"}]]
        else:
            assert not bindings
    edge, data = set(containers["web"]), set(containers["db"])
    assert len(edge) == len(data) == 1 and edge.isdisjoint(data)
    assert set(containers["api"]) == edge | data
    assert set(containers["redis"]) == data
    assert command("docker", "network", "inspect", "-f", "{{.Internal}}", *data) == "true"
    assert containers["web"][next(iter(edge))]["IPAddress"] == "172.30.56.2"

    # Verify which address the actual login limiter receives through Nginx.
    for address in ("192.0.2.10", "192.0.2.11"):
        status = command(
            "curl", "--cacert", ".env.tls/cert.pem", "-sS", "-o", "/dev/null",
            "-w", "%{http_code}", "-H", "Origin: " + BASE, "-H", "X-CSRF-Intent: 1",
            "-H", "X-Forwarded-For: " + address, "-H", "Content-Type: application/json",
            "-d", "{}", BASE + "/api/v1/auth/login",
        )
        assert status == "422"
    redis = [*COMPOSE, "exec", "-T", "redis", "redis-cli", "--raw"]
    keys = command(*redis, "--scan", "--pattern", "auth:login:ip:*").splitlines()
    assert len(keys) == 1 and command(*redis, "GET", keys[0]) == "2"
    assert keys[0].split("ip:")[1] not in {"192.0.2.10", "192.0.2.11", "172.30.56.2", "unknown"}
    print("Network isolation and proxy attribution passed")


def submit(page, register=False):
    path = "/register" if register else "/login"
    page.goto(BASE + path)
    page.fill("#email", EMAIL)
    page.fill("#password", PASSWORD)
    if register:
        page.fill("#confirmPassword", PASSWORD)
    with page.expect_response(BASE + "/api/v1/auth" + path) as result:
        page.click('button[type="submit"]')
    assert result.value.status == (202 if register else 200)
    if not register:
        page.wait_for_url(BASE + "/dashboard")
        expect(page.locator("main")).to_contain_text(EMAIL)
        return result.value.json()["access_token"]


def logout(page):
    page.get_by_label("Account options").click()
    page.get_by_text("Sign out", exact=True).click()
    page.wait_for_url(re.compile(r"/login(?:\?|$)"))
    assert not any(c["name"] == "refresh_token" for c in page.context.cookies())


def refresh_cookie(context):
    cookie, = [c for c in context.cookies() if c["name"] == "refresh_token"]
    assert cookie["secure"] and cookie["httpOnly"] and cookie["sameSite"] == "Lax"
    assert cookie["path"] == "/api/v1/auth"
    return cookie["value"]


def exercise(context):
    page = context.new_page()
    page.set_default_timeout(12000)
    headers = context.request.get(BASE + "/login").headers
    policy = headers["content-security-policy"]
    assert "script-src 'self';" in policy and "frame-ancestors 'none'" in policy
    violations = []
    page.on("console", lambda msg: violations.append(msg.type)
            if "content security policy" in msg.text.lower() else None)
    submit(page, register=True)
    access = submit(page)
    statuses = page.evaluate("""token => Promise.all(
        ['/auth/me', '/admin/stats', '/admin/users'].map(async path => {
            const response = await fetch('/api/v1' + path, {
                headers: {Authorization: 'Bearer ' + token}
            })
            return response.status
        })
    )""", access)
    assert statuses == [200, 403, 403]
    original = refresh_cookie(context)
    page.reload()
    expect(page.locator("main")).to_contain_text(EMAIL)
    assert refresh_cookie(context) != original
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(BASE + "/profile")
    expect(page.locator("main")).to_contain_text(EMAIL)
    page.goto(BASE + "/admin/users")
    page.wait_for_url(BASE + "/403")
    page.goto(BASE + "/dashboard")
    expect(page.locator("main")).to_contain_text(EMAIL)
    other = context.new_page()
    other.goto(BASE + "/profile")
    expect(other.locator("main")).to_contain_text(EMAIL)
    logout(page)
    other.wait_for_url(re.compile(r"/login(?:\?|$)"))
    other.close()
    print("Registration, login, restoration, rotation, profile, denial and cross-tab logout passed")

    # Grant only the account created in this run, after its session ended.
    sql = ("INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id "
           f"FROM users u CROSS JOIN roles r WHERE u.email='{EMAIL}' AND r.name='ADMIN'")
    assert command(*COMPOSE, "exec", "-T", "db", "psql", "-U", "postgres",
                   "-d", "auth", "-v", "ON_ERROR_STOP=1", "-c", sql) == "INSERT 0 1"
    page.set_viewport_size({"width": 1280, "height": 900})
    submit(page)
    page.goto(BASE + "/admin")
    expect(page.get_by_text("Total users", exact=True)).to_be_visible()
    # Simulate one expired access response. Refresh and retry must hit the real API.
    page.route("**/api/v1/admin/stats", lambda route: route.fulfill(status=401, json={}), times=1)
    before = refresh_cookie(context)
    with page.expect_response(BASE + "/api/v1/auth/refresh") as refreshed:
        page.get_by_text("Refresh statistics", exact=True).click()
    assert refreshed.value.status == 200 and refresh_cookie(context) != before
    expect(page.get_by_text("Total users", exact=True)).to_be_visible()
    page.goto(BASE + "/admin/users")
    expect(page.locator("tbody")).to_contain_text(EMAIL)
    page.get_by_placeholder("Search email").fill("no-such-user")
    expect(page.locator("tbody")).to_have_count(0)
    page.get_by_placeholder("Search email").fill(EMAIL)
    expect(page.locator("tbody")).to_contain_text(EMAIL)
    logout(page)
    assert not violations, "CSP violation during browser acceptance"
    print("Admin dashboard, automatic refresh after simulated 401, listing, search and logout passed")


if __name__ == "__main__":
    if os.getenv("GITHUB_ACTIONS") != "true" or os.getenv("RUNNER_ENVIRONMENT") != "github-hosted":
        raise SystemExit("Requires a disposable GitHub-hosted runner")
    inspect_stack()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        exercise(browser.new_context(ignore_https_errors=True))
        browser.close()
