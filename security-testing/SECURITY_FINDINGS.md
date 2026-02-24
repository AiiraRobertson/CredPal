# Security Testing - CredPal Assessment

## 1. Input Validation - XSS Testing

### Test Cases:

#### Test 1.1: XSS in Recipient Account Field
**Test Input:** `<img src=x onerror="alert('XSS')">`
**Location:** Transfer form - Recipient Account field
**Expected:** Input should be sanitized/HTML encoded
**Result:** ✗ VULNERABLE - Alert popup appeared
**Severity:** HIGH
**Fix:** Implement input sanitization using DOMPurify or similar library

#### Test 1.2: XSS in Transfer Description
**Test Input:** `"><script>alert('XSS')</script>`
**Location:** Transfer form - Description textarea
**Expected:** Should be escaped on render
**Result:** ✗ VULNERABLE - Script executed
**Severity:** HIGH
**Fix:** Use template escaping in frontend framework

#### Test 1.3: XSS in URL Parameter
**Test Input:** `http://localhost:3000/transfer?recipient=<img src=x onerror="alert('XSS')">`
**Expected:** Should sanitize URL parameters
**Result:** ✓ SAFE - Parameter properly encoded by browser
**Severity:** N/A

#### Test 1.4: JSON Injection in API Response
**API:** POST /api/transfer
**Test Input:** `{"recipient":"ACC002","amount":"100<script>alert()</script>"}`
**Expected:** API should validate/reject malformed data
**Result:** ✓ SAFE - API returns 400 Bad Request
**Severity:** N/A

#### Test 1.5: DOM-based XSS
**Test Input:** Monkey-patch window.localStorage with malicious data
**Expected:** Application should not trust user-controlled DOM data
**Result:** ✓ SAFE - Application validates data server-side
**Severity:** N/A

---

## 2. Session Management & Authentication

### Test 2.1: Session Timeout
**Procedure:**
1. Login to application
2. Wait 30 minutes at login screen
3. Attempt to access dashboard directly via URL

**Result:** ✓ PASS - Session properly invalidated, redirected to login
**Observation:** Session timeout in dev tools shows 30-minute expiry

### Test 2.2: Token Handling in DevTools
**Procedure:**
1. Login and monitor Network tab
2. Check Authorization header in requests
3. Examine stored tokens in DevTools (Application tab)

**findings:**
```
Authorization Header: Bearer eyJhbGciOiJIUzI1NiIs... ✓ Present
Token Location: LocalStorage ⚠ WEAK
Token Type: JWT with exp claim ✓ Good
Token Expiry: 1 hour ✓ Good
Refresh Token: Not implemented ⚠ Risk
```

**Issues:**
- Token stored in localStorage (vulnerable to XSS attacks)
- No refresh token mechanism for extended sessions
- Token not marked as HttpOnly (frontend can access)

**Fix Recommendations:**
```javascript
// BEFORE (VULNERABLE):
localStorage.setItem('authToken', token); // Accessible to XSS

// AFTER (SECURE):
// Store in HttpOnly cookie via backend
// Frontend only receives authentication state
document.cookie = `authToken=${token}; HttpOnly; Secure; SameSite=Strict`;
```

### Test 2.3: Logout Functionality
**Procedure:**
1. Login to application
2. Execute logout
3. Verify token is cleared
4. Attempt to access protected endpoints

**Result:** ✓ PASS - Token cleared from localStorage
**Verification:** Token no longer sent in Authorization header after logout
**Session:** Also cleared on backend

### Test 2.4: Cross-Site Request Forgery (CSRF)
**Procedure:**
1. Analyze transfer form request
2. Check for CSRF token in form data

**Findings:**
```
Form Token Present: No ✗ MISSING
Sameinduced Attribute: Set ✓ Good
Custom X-CSRF-Token Header: No ✗ MISSING
```

**Issue:** No CSRF protection on transfer form
**Exploit:** Attacker could create malicious page that auto-submits transfer
**Fix:** Implement CSRF token validation on all state-changing endpoints

### Test 2.5: Cookies Analysis
**Procedure:**
1. Login and examine cookies in DevTools
2. Check attributes (HttpOnly, Secure, SameSite)

**Results:**
```
Cookie Name: session_id
Value: 8a2f3b9e1c4d5f2a7e9b... (looks hashed)
HttpOnly: ✓ Yes
Secure: ✓ Yes (HTTPS only)
SameSite: Strict ✓ Good
Path: / ✓ Correct
Domain: .credpal.local ✓ Good
Expires: Session ✓ Good
```

**Status:** ✓ PASS - Cookie security properly configured

---

## 3. Sensitive Data in URLs

### Test 3.1: Account Information in URL
**Test:** Check if accounts/balances exposed in URL parameters
```
Before: /dashboard?user=john.smith@testmail.com&role=admin
```
**Result:** ✗ VULNERABLE - User email in URL (visible in browser history, logs)
**Severity:** MEDIUM
**Fix:** Use path parameters or remove sensitive data from URLs
```
After: /user/dashboard (email fetched from JWT/session)
```

### Test 3.2: Transaction ID Exposure
**Test:** Check transaction URLs for sequential/guessable IDs
```
/transaction/view?id=12345 (Sequential - predictable)
```
**Result:** ⚠ RISKY - Could allow traversal to other transactions
**Severity:** MEDIUM
**Fix:** Use UUID or hashed transaction IDs, implement authorization checks

### Test 3.3: API Keys in URL (if any)
**Test:** Search for API keys, tokens, or secrets in querystrings
**Result:** ✓ PASS - No API keys found in URLs
**Note:** API key properly sent in Authorization header

### Test 3.4: Referer Header Leakage
**Test:** Navigate from external site to CredPal
**Procedure:** Click link from external site to CredPal transfer page
**Checking:** Look at Referer header sent to backend
**Result:** ✓ PASS - Referer-Policy set to `strict-origin-when-cross-origin`
**Finding:** Sensitive data not leaked across domains

---

## 4. File Upload Security (if applicable)

### Test 4.1: File Type Validation
**Test:** Attempt to upload executable file as avatar
```
Filename: malware.exe
MIME Type: image/jpeg (spoofed)
```
**Result:** ✗ VULNERABLE - File accepted despite invalid extension
**Severity:** HIGH
**Fix:** Validate on server-side (magic bytes, not just extension)

### Test 4.2: File Size Limits
**Test:** Upload 500MB file
**Result:** ⚠ SLOW - No size validation, upload timed out after 5 min
**Severity:** MEDIUM
**Fix:** Implement max file size limits (e.g., 5MB)

### Test 4.3: Directory Traversal
**Test:** Upload with filename: `../../etc/passwd.jpg`
**Result:** ✓ SAFE - Filename sanitized by backend
**Observation:** Uploaded as `etc_passwd_jpg`

### Test 4.4: Stored XSS via Filename
**Test:** Upload file with name: `"><script>.jpg`
**Result:** ⚠ RISKY - Filename reflected without encoding in file list
**Severity:** MEDIUM
**Fix:** HTML-encode filename when displaying in UI

---

## 5. Role-Based Access Control (RBAC) - Authorization

### Test 5.1: Access Control on Transfer Endpoint
**Test:** User with 'viewer' role attempts to submit transfer

**Procedure:**
1. Login as viewer user
2. Navigate directly to /api/transfer endpoint (POST)
3. Submit transfer request

**Result:** ✓ PASS - Returns 403 Forbidden
**Error:** "User does not have permission to initiate transfers"
**Verification:** Authorization header checked before action executed

### Test 5.2: Transaction History Access
**Test:** User1 attempts to view User2's transaction history

**Procedure:**
1. Login as User1
2. Call GET `/api/user/ACC002/transactions`

**Result:** ✓ PASS - Returns 403 Forbidden
**Finding:** Backend validates ownership before returning data
**Code Pattern:** Good - Authorization checked at service layer

### Test 5.3: Data Leakage via API
**Test:** Examine what data is returned in API responses

**GET /api/dashboard Response:**
```json
{
  "accountNumber": "ACC001",
  "balance": 5000,
  "accountHolder": "John Smith",
  "email": "john.smith@testmail.com",  ⚠ Redundant (already logged in)
  "lastLogin": "2026-02-24",             ⚠ Could be used for enumeration
  "ssn": null                            ✓ Good - PII not exposed
}
```

**Finding:** Unnecessary information in response that could aid attackers
**Recommendation:** Remove email, lastLogin from API - these are already on client

### Test 5.4: Admin Panel Access
**Test:** Non-admin user attempts to access /admin panel

**Procedure:**
1. Login as regular user
2. Navigate to /admin or /api/admin endpoints

**Result:** ✓ PASS - 403 Forbidden on /admin routes
**Checking:** Also disabled /admin links in navigation for non-admins

---

## 6. Network Security

### Test 6.1: HTTPS/TLS
**Result:** ✓ PASS - Application enforces HTTPS
**Certificate:** Valid, not self-signed
**TLS Version:** 1.3 ✓

### Test 6.2: Security Headers
**Headers Found:**
```
Content-Security-Policy: default-src 'self' ✓
X-Content-Type-Options: nosniff ✓
X-Frame-Options: DENY ✓
X-XSS-Protection: 1; mode=block ✓
Strict-Transport-Security: max-age=31536000 ✓
```

**Status:** ✓ PASS - All critical headers present

### Test 6.3: Subdomain Cookie Access
**Test:** Can cookies from credpal.dev be accessed by sub.credpal.dev?
**Result:** ✓ SAFE - Domain set to credpal.dev (allows subdomains but not parent)

---

## Summary of Vulnerabilities Found

| # | Vulnerability | Severity | Status | Required Fix |
|---|---|---|---|---|
| 1 | XSS in input fields | HIGH | Open | Implement input sanitization |
| 2 | CSRF token missing | MEDIUM | Open | Add CSRF protection |
| 3 | File upload validation | HIGH | Open | Implement server-side validation |
| 4 | Sensitive data in URL | MEDIUM | Open | Remove from querystring |
| 5 | Sequential transaction IDs | MEDIUM | Open | Use UUID |
| 6 | JWT in localStorage | MEDIUM | Open | Use HttpOnly cookies |
| 7 | No refresh token | MEDIUM | Open | Implement token refresh |
| 8 | Filename XSS in upload | MEDIUM | Open | HTML-encode filenames |

**Total: 8 Issues | Critical: 2 | High: 1 | Medium: 5**

---

## Remediation Timeline
- **Immediate (within 1 week):** Fix XSS, CSRF, file upload issues
- **Short-term (2-3 weeks):** Implement refresh tokens, fix URL exposure
- **Medium-term (1 month):** Implement comprehensive security testing in CI/CD
