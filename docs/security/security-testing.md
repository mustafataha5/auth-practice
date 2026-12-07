# Security testing

## Backend baseline

Reported command from backend:

```bash
python -m pytest tests/*.py -v
```

**Result supplied by developer: 30 passed in 3.52s.** Not independently rerun.

| Test suite | Passed | Coverage |
|---|---:|---|
| test_rate_limit.py | 1 | Rate limit exceeded |
| test_rbac.py | 7 | Anonymous/user denial, user roles, admin users/stats, revocation, forged role |
| test_refresh_security.py | 3 | Unknown secret, consumed token, concurrent refresh |
| test_registration.py | 7 | Success, duplicate/case-normalized email, invalid email, weak password, default role |
| test_sessions.py | 12 | Login success/failure, protected me, missing/invalid JWT, rotation, logout, CSRF and origin checks |
| **Total** | **30** | |

Passing tests establish the tested behavior, not a complete security audit.

## Frontend acceptance checklist (pending)

- [ ] Build succeeds with ng build.
- [ ] Registration and duplicate/invalid input errors.
- [ ] Login success, invalid credentials and rate limiting.
- [ ] Access token attached only to intended API endpoints.
- [ ] Credentialed cookie calls and required CSRF header.
- [ ] Expired access token triggers one refresh and one retry.
- [ ] Concurrent 401s share one refresh; late 401 uses current session token.
- [ ] Refresh failures clear local access and do not loop.
- [ ] 403 does not trigger refresh.
- [ ] Reload restores valid session or presents login.
- [ ] Logout revokes server session; failures handled honestly.
- [ ] Concurrent logout/login/refresh and multiple browser tabs.
- [ ] Old account requests cannot replay under a different identity.
- [ ] User cannot open admin data; admin access and role revocation verified.
- [ ] No token persistence or sensitive logging.
- [ ] Cookie flags and CORS checked in browser developer tools.

Future CI should run backend tests and Angular build/tests on pull requests.
