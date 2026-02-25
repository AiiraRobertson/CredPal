// CredPal Negative & Edge Case Testing
// Purpose: Test error scenarios, validation, and edge cases
// Run: npm run test:negative

describe('CredPal Error Handling & Edge Cases', () => {
    let testData;

    before(() => {
        cy.fixture('users').then((data) => {
            testData = data;
        });
    });

    describe('Login Error Scenarios', () => {
        // EC001: Invalid email format
        it('EC001: Login rejects invalid email format', () => {
            cy.visit('/login');
            cy.get('input[data-testid="email-input"]').type('invalidemail');
            cy.get('input[data-testid="password-input"]').type('password123');
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Invalid email');
        });

        // EC002: Empty email field
        it('EC002: Login requires email address', () => {
            cy.visit('/login');
            cy.get('input[data-testid="password-input"]').type('password123');
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Email is required');
        });

        // EC003: Empty password field
        it('EC003: Login requires password', () => {
            cy.visit('/login');
            cy.get('input[data-testid="email-input"]').type(testData.user1.email);
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Password is required');
        });

        // EC004: Wrong password
        it('EC004: Login fails with incorrect password', () => {
            cy.visit('/login');
            cy.get('input[data-testid="email-input"]').type(testData.user1.email);
            cy.get('input[data-testid="password-input"]').type('WrongPassword123');
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Invalid credentials');
        });

        // EC005: Non-existent user
        it('EC005: Login fails for non-existent user', () => {
            cy.visit('/login');
            cy.get('input[data-testid="email-input"]').type('nonexistent@test.com');
            cy.get('input[data-testid="password-input"]').type('password123');
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'User not found');
        });

        // EC006: SQL injection attempt in email
        it('EC006: Input sanitization - SQL injection attempt', () => {
            cy.visit('/login');
            cy.get('input[data-testid="email-input"]').type("' OR '1'='1");
            cy.get('input[data-testid="password-input"]').type('password');
            cy.get('button[data-testid="login-btn"]').click();
            // Should either reject or treat as invalid input
            cy.get('[data-testid="error-message"]').should('be.visible');
        });
    });

    describe('Transfer Validation & Edge Cases', () => {
        beforeEach(() => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.navigateToTransfer();
        });

        // EC007: Transfer with empty recipient
        it('EC007: Transfer requires recipient account', () => {
            cy.get('input[data-testid="transfer-amount"]').type('100');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Recipient is required');
        });

        // EC008: Transfer with empty amount
        it('EC008: Transfer requires amount', () => {
            cy.get('input[data-testid="recipient-account"]').type('ACC002');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Amount is required');
        });

        // EC009: Transfer with zero amount
        it('EC009: Transfer rejects zero amount', () => {
            cy.get('input[data-testid="recipient-account"]').type('ACC002');
            cy.get('input[data-testid="transfer-amount"]').type('0');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Amount must be greater than 0');
        });

        // EC010: Transfer with negative amount
        it('EC010: Transfer rejects negative amount', () => {
            cy.get('input[data-testid="recipient-account"]').type('ACC002');
            cy.get('input[data-testid="transfer-amount"]').type('-100');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Amount must be positive');
        });

        // EC011: Transfer exceeding balance
        it('EC011: Transfer exceeds available balance', () => {
            cy.getBalance().then((balance) => {
                const excessAmount = balance + 1000;
                cy.get('input[data-testid="recipient-account"]').type('ACC002');
                cy.get('input[data-testid="transfer-amount"]').type(excessAmount.toString());
                cy.get('button[data-testid="submit-transfer-btn"]').click();
                cy.get('[data-testid="error-message"]').should('contain', 'Insufficient balance');
            });
        });

        // EC012: Transfer to self
        it('EC012: Transfer to same account rejected', () => {
            cy.get('input[data-testid="recipient-account"]').type(testData.user1.accountNumber);
            cy.get('input[data-testid="transfer-amount"]').type('100');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Cannot transfer to same account');
        });

        // EC013: Transfer to non-existent account
        it('EC013: Transfer to invalid account number', () => {
            cy.get('input[data-testid="recipient-account"]').type('INVALID123');
            cy.get('input[data-testid="transfer-amount"]').type('100');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Account not found');
        });

        // EC014: Very large amount transfer
        it('EC014: Large amount transfer validation', () => {
            cy.get('input[data-testid="recipient-account"]').type('ACC002');
            cy.get('input[data-testid="transfer-amount"]').type('99999999');
            cy.get('button[data-testid="submit-transfer-btn"]').click();
            cy.get('[data-testid="error-message"]').should('contain', 'Amount exceeds maximum limit');
        });

        // EC015: XSS attempt in description field
        it('EC015: Description field sanitization', () => {
            cy.get('input[data-testid="recipient-account"]').type('ACC002');
            cy.get('input[data-testid="transfer-amount"]').type('100');
            cy.get('textarea[data-testid="transfer-description"]').type('<script>alert("XSS")</script>');
            cy.get('button[data-testid="submit-transfer-btn"]').click();

            // Description should be saved as plain text
            cy.get('[data-testid="transfer-success-message"]').should('be.visible');
            cy.window().should('not.have.property', 'alert');
        });
    });

    describe('Session & Authentication Edge Cases', () => {
        // EC016: Expired session logout
        it('EC016: Expired session redirects to login', () => {
            cy.login(testData.user1.email, testData.user1.password);

            // Simulate session expiry
            cy.clearCookie('session_id');
            cy.get('[data-testid="nav-history"]').click();

            // Should redirect to login
            cy.get('[data-testid="login-title"]', { timeout: 5000 }).should('be.visible');
        });

        // EC017: Multiple rapid login attempts
        it('EC017: Multiple rapid logins handled', () => {
            cy.visit('/login');
            cy.get('input[data-testid="email-input"]').type(testData.user1.email);
            cy.get('input[data-testid="password-input"]').type(testData.user1.password);

            // Click 3 times rapidly
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('button[data-testid="login-btn"]').click();
            cy.get('button[data-testid="login-btn"]').click();

            // Should only process one login
            cy.get('[data-testid="dashboard-header"]', { timeout: 8000 }).should('exist');
        });

        // EC018: Back button after logout
        it('EC018: Cannot access dashboard after logout via back button', () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.logout();

            cy.go('back');
            cy.get('[data-testid="login-title"]').should('be.visible');
        });
    });

    describe('UI/UX Edge Cases', () => {
        // EC019: Very long input values
        it('EC019: Long input values handled correctly', () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.navigateToTransfer();

            const longDescription = 'A'.repeat(500);
            cy.get('textarea[data-testid="transfer-description"]').type(longDescription);

            // Should either truncate or accept without breaking layout
            cy.get('[data-testid="transfer-form"]').should('be.visible');
        });

        // EC020: Special characters in input
        it('EC020: Special characters in amount field', () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.navigateToTransfer();

            cy.get('input[data-testid="transfer-amount"]').type('$100.99@#$%');
            // Should sanitize to valid number or reject
            cy.get('input[data-testid="transfer-amount"]').invoke('val').should('match', /^\d+\.?\d*$/);
        });
    });

    afterEach(() => {
        cy.logout();
    });
});
