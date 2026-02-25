# CredPal QA - Defect Log

## Defect Template Standard
```
DEFECT ID: [Unique ID]
TITLE: [Brief description]
SEVERITY: [Critical/High/Medium/Low]
PRIORITY: [P1/P2/P3/P4]
COMPONENT/MODULE: [Which part affected]
DESCRIPTION: [Detailed description of the issue]
STEPS TO REPRODUCE:
  1. Step 1
  2. Step 2
  3. Step 3
EXPECTED RESULT: [What should happen]
ACTUAL RESULT: [What actually happened]
ENVIRONMENT: [OS, Browser, Version]
DATE REPORTED: [Date]
STATUS: [Open/In Progress/Fixed/Closed]
ASSIGNED TO: [Developer name]
```

---

## DEFECT 001
**ID:** CRED-001  
**TITLE:** XSS vulnerability in transfer description field  
**SEVERITY:** HIGH  
**PRIORITY:** P1  
**COMPONENT:** Transfer Module  
**DESCRIPTION:** User is able to inject malicious JavaScript code in the transfer description field. When the transaction history is viewed, the injected code executes in the browser.  
**STEPS TO REPRODUCE:**
1. Navigate to Transfer page
2. Enter `"><script>alert('XSS')</script>` in Description field
3. Submit transfer
4. View transaction history
5. Observe alert popup appears

**EXPECTED RESULT:** Input should be sanitized and displayed as plain text  
**ACTUAL RESULT:** JavaScript code executes, showing alert popup  
**ENVIRONMENT:** Chrome 122.0.6261.69, Windows 11, localhost  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Backend Team  
**NOTES:** This is critical security vulnerability affecting all users

---

## DEFECT 002
**ID:** CRED-002  
**TITLE:** Transfer API response time exceeds acceptable threshold under load  
**SEVERITY:** MEDIUM  
**PRIORITY:** P2  
**COMPONENT:** Transfer/Performance  
**DESCRIPTION:** When 10+ concurrent users attempt transfers simultaneously, the response time increases from 900ms to 3500ms, violating SLA of <800ms.  
**STEPS TO REPRODUCE:**
1. Use JMeter to simulate 10 concurrent users
2. Each user performs one transfer
3. Monitor Network tab for response times
4. Observe 10 requests taking progressively longer

**EXPECTED RESULT:** All requests should complete within 800ms  
**ACTUAL RESULT:** Average response time is 1500ms at 10 concurrent users  
**ENVIRONMENT:** Load test environment, 10 VUsers  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Database/Backend Team  
**ROOT CAUSE:** DB connection pool exhausted at 10+ connections  
**RECOMMENDATION:** Increase pool size from 10 to 30

---

## DEFECT 003
**ID:** CRED-003  
**TITLE:** User email address exposed in browser URL history  
**SEVERITY:** MEDIUM  
**PRIORITY:** P2  
**COMPONENT:** Dashboard  
**DESCRIPTION:** User email is passed as a URL parameter and stored in browser history, allowing potential privacy concerns.  
**STEPS TO REPRODUCE:**
1. Navigate to `/dashboard?user=john.smith@testmail.com`
2. Page loads correctly
3. Check browser history (Ctrl+H)
4. Email address visible in URL

**EXPECTED RESULT:** Email should not be in URL parameters  
**ACTUAL RESULT:** Email visible in browser history and logs  
**ENVIRONMENT:** Chrome 122.0, Windows 11  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Frontend Team  
**NOTES:** PII exposure risk - should use session/JWT instead

---

## DEFECT 004
**ID:** CRED-004  
**TITLE:** No CSRF token validation on transfer form  
**SEVERITY:** HIGH  
**PRIORITY:** P1  
**COMPONENT:** Transfer Module  
**DESCRIPTION:** Transfer form lacks CSRF token protection. An attacker could craft a malicious webpage that auto-submits transfers from victim's account.  
**STEPS TO REPRODUCE:**
1. Intercept transfer request in proxy
2. Observe no X-CSRF-Token header
3. Remove CSRF token from request (if none exists, no error)
4. Request succeeds without token

**EXPECTED RESULT:** All POST requests should include valid CSRF token  
**ACTUAL RESULT:** Request succeeds without CSRF protection  
**ENVIRONMENT:** Proxy testing  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Frontend/Backend Team  
**RISK:** Critical security flaw allowing account takeover attacks

---

## DEFECT 005
**ID:** CRED-005  
**TITLE:** File upload accepts executable files disguised as images  
**SEVERITY:** HIGH  
**PRIORITY:** P1  
**COMPONENT:** Profile/File Upload  
**DESCRIPTION:** User can upload .exe files by changing MIME type to image/jpeg. Server accepts the file without proper validation.  
**STEPS TO REPRODUCE:**
1. Open profile settings
2. Click "Upload Avatar"
3. Select malware.exe file
4. Right-click → Change MIME type to image/jpeg
5. Upload succeeds
6. Malicious file stored on server

**EXPECTED RESULT:** Only actual image files should be accepted  
**ACTUAL RESULT:** Executable file accepted and stored  
**ENVIRONMENT:** Chrome DevTools, Windows 11  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Backend/Security Team  
**NOTES:** Requires server-side magic byte validation

---

## DEFECT 006
**ID:** CRED-006  
**TITLE:** Transfer confirmation page shows incorrect balance calculation  
**SEVERITY:** MEDIUM  
**PRIORITY:** P2  
**COMPONENT:** Transfer Confirmation  
**DESCRIPTION:** After submitting a transfer of $100 from account with $5000, confirmation shows remaining balance as $4800 instead of $4900.  
**STEPS TO REPRODUCE:**
1. Login with balance of $5000
2. Initiate transfer of $100
3. Review confirmation page
4. Observe "Remaining Balance: $4800"

**EXPECTED RESULT:** Remaining balance should be $4900 ($5000 - $100)  
**ACTUAL RESULT:** Shows $4800 (missing $100)  
**ENVIRONMENT:** Chrome, localhost  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Frontend Team  
**NOTES:** Calculation error in confirmation display logic

---

## DEFECT 007
**ID:** CRED-007  
**TITLE:** Logout function clears token but doesn't invalidate session server-side  
**SEVERITY:** MEDIUM  
**PRIORITY:** P2  
**COMPONENT:** Authentication  
**DESCRIPTION:** Although client clears localStorage token, server continues to accept the same token for up to 1 hour. Token should be blacklisted on logout.  
**STEPS TO REPRODUCE:**
1. Login and copy auth token from DevTools
2. Logout (token removed from localStorage)
3. Manually set token back in localStorage
4. Refresh page
5. Observe user still logged in

**EXPECTED RESULT:** Token should be invalid after logout  
**ACTUAL RESULT:** Token remains valid for 1 hour despite logout  
**ENVIRONMENT:** Chrome, localhost  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Backend Team  
**RISK:** User session can be hijacked after logout with token

---

## DEFECT 008
**ID:** CRED-008  
**TITLE:** Transaction ID sequence is predictable and allows data traversal  
**SEVERITY:** MEDIUM  
**PRIORITY:** P2  
**COMPONENT:** Transactions  
**DESCRIPTION:** Transaction IDs are sequential (TXN001, TXN002, etc). User can access any transaction by guessing ID, bypassing ownership checks.  
**STEPS TO REPRODUCE:**
1. Logout from own account
2. Try to access `/api/transaction/12345` 
3. Get another user's transaction data

**EXPECTED RESULT:** Should return 403 Forbidden  
**ACTUAL RESULT:** Returns transaction even without ownership  
**ENVIRONMENT:** API testing  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Backend Team  
**FIX:** Use UUID for transaction IDs and enforce authorization

---

## DEFECT 009
**ID:** CRED-009  
**TITLE:** Dashboard page takes 15 seconds to load on first visit  
**SEVERITY:** MEDIUM  
**PRIORITY:** P3  
**COMPONENT:** Dashboard Performance  
**DESCRIPTION:** First page load of dashboard is significantly slow (15 seconds) compared to subsequent loads (2 seconds). Missing caching headers.  
**STEPS TO REPRODUCE:**
1. Clear browser cache (Ctrl+Shift+Delete)
2. Navigate to dashboard
3. Monitor Network tab
4. Observe page load time

**EXPECTED RESULT:** Dashboard should load within 3 seconds  
**ACTUAL RESULT:** Initial load takes 15 seconds  
**ENVIRONMENT:** Chrome, Throttling: Fast 3G  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Frontend Team  
**RECOMMENDATION:** Implement caching, lazy loading for non-critical assets

---

## DEFECT 010
**ID:** CRED-010  
**TITLE:** No input validation on transfer amount field - allows negative values  
**SEVERITY:** MEDIUM  
**PRIORITY:** P2  
**COMPONENT:** Transfer Module  
**DESCRIPTION:** User can enter negative amounts in transfer field (e.g., -100), which could be exploited to add funds instead of transferring.  
**STEPS TO REPRODUCE:**
1. Go to Transfer page
2. Enter amount: "-100"
3. Submit transfer
4. Check if funds were added to recipient

**EXPECTED RESULT:** Only positive amounts should be accepted  
**ACTUAL RESULT:** Negative amounts accepted and processed  
**ENVIRONMENT:** Chrome, localhost  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Frontend Team  
**NOTE:** Check backend validation as well

---

## DEFECT 011
**ID:** CRED-011  
**TITLE:** Session cookie not marked as Secure in HTTP environment  
**SEVERITY:** HIGH  
**PRIORITY:** P1  
**COMPONENT:** Authentication  
**DESCRIPTION:** In development/staging (HTTP), session cookies are not protected with Secure flag. This allows MITM attacks.  
**STEPS TO REPRODUCE:**
1. Login in HTTP (non-HTTPS) environment
2. Check DevTools → Application → Cookies
3. Observe "Secure" flag is absent

**EXPECTED RESULT:** All sensitive cookies should have Secure flag in HTTPS  
**ACTUAL RESULT:** Secure flag not set  
**ENVIRONMENT:** staging.credpal.local (HTTP)  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** DevOps/Backend Team  
**FIX:** Configure secure flag in environment-specific cookie settings

---

## DEFECT 012
**ID:** CRED-012  
**TITLE:** Missing rate limiting on login endpoint - allows brute force attacks  
**SEVERITY:** HIGH  
**PRIORITY:** P1  
**COMPONENT:** Authentication  
**DESCRIPTION:** Login endpoint has no rate limiting. Attacker can spam login attempts without restriction to guess passwords.  
**STEPS TO REPRODUCE:**
1. Write script to attempt 1000 login requests per minute
2. Send requests with different passwords
3. No errors received despite excessive attempts

**EXPECTED RESULT:** After 5 failed attempts, IP should be temporarily blocked  
**ACTUAL RESULT:** All requests processed without throttling  
**ENVIRONMENT:** API testing  
**DATE REPORTED:** 2026-02-24  
**STATUS:** Open  
**ASSIGNED TO:** Backend Team  
**FIX:** Implement rate limiting with exponential backoff

---

## Summary Statistics
- **Total Defects:** 12
- **Critical:** 3 (CRED-001, CRED-004, CRED-005)
- **High:** 3 (CRED-011, CRED-012, plus 3 above)
- **Medium:** 6 (CRED-002, CRED-003, CRED-006, CRED-007, CRED-008, CRED-009, CRED-010)
- **Open:** 12
- **In Progress:** 0
- **Fixed:** 0

## Severity Distribution
```
Critical: ███████ 3 (25%)
High:     █████████ 3 (25%)
Medium:   ██████████████ 6 (50%)
Low:      (0%)
```

## Recommended Fix Priority
1. CRED-001, CRED-004, CRED-005 (Security vulnerabilities)
2. CRED-011, CRED-012 (Authentication issues)
3. CRED-002 (Performance SLA violation)
4. Rest of defects in following sprint
