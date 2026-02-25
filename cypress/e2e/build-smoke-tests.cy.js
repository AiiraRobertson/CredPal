// CredPal Build Smoke Tests - Critical Path Validation
// Purpose: Verify app loads and core functionality works after build
// Run: npm run test:smoke

describe('CredPal Build - Smoke Tests', () => {
    let testData;

    before(() => {
        cy.fixture('users').then((data) => {
            testData = data;
        });
    });

    // Smoke Test 1: App loads and responds
    it('ST001: Application loads successfully', () => {
        cy.visit('/');
        cy.get('body').should('exist');
        cy.get('[data-testid="login-title"]', { timeout: 5000 }).should('be.visible');
    });

    // Smoke Test 2: No JavaScript errors on load
    it('ST002: No console errors on initial load', () => {
        const errors = [];
        cy.on('uncaught:exception', (err) => {
            errors.push(err.message);
            return false;
        });

        cy.visit('/');
        cy.window().then((win) => {
            expect(errors.length).to.equal(0);
        });
    });

    // Smoke Test 3: Login page renders all elements
    it('ST003: Login form has all required elements', () => {
        cy.visit('/login');
        cy.get('input[data-testid="email-input"]').should('be.visible');
        cy.get('input[data-testid="password-input"]').should('be.visible');
        cy.get('button[data-testid="login-btn"]').should('be.visible');
        cy.get('[data-testid="login-title"]').should('contain', 'Login');
    });

    // Smoke Test 4: Successful login flow
    it('ST004: User can login successfully', () => {
        cy.login(testData.user1.email, testData.user1.password);
        cy.get('[data-testid="dashboard-header"]', { timeout: 8000 }).should('exist');
        cy.get('[data-testid="username-display"]').should('contain', testData.user1.name);
    });

    // Smoke Test 5: Dashboard displays key information
    it('ST005: Dashboard displays account information', () => {
        cy.login(testData.user1.email, testData.user1.password);
        cy.get('[data-testid="account-number"]').should('be.visible');
        cy.get('[data-testid="account-balance"]').should('be.visible');
        cy.get('[data-testid="username-display"]').should('be.visible');
    });

    // Smoke Test 6: Navigation menu is functional
    it('ST006: Navigation menu items are accessible', () => {
        cy.login(testData.user1.email, testData.user1.password);
        cy.get('[data-testid="nav-dashboard"]').should('be.visible');
        cy.get('[data-testid="nav-transfer"]').should('be.visible');
        cy.get('[data-testid="nav-history"]').should('be.visible');
        cy.get('[data-testid="nav-menu"]').should('be.visible');
    });

    // Smoke Test 7: Transfer page loads
    it('ST007: Transfer page loads without errors', () => {
        cy.login(testData.user1.email, testData.user1.password);
        cy.navigateToTransfer();
        cy.get('[data-testid="transfer-form"]', { timeout: 5000 }).should('be.visible');
    });

    // Smoke Test 8: Transaction history page loads
    it('ST008: Transaction history page loads', () => {
        cy.login(testData.user1.email, testData.user1.password);
        cy.get('[data-testid="nav-history"]').click();
        cy.get('[data-testid="transaction-list"]', { timeout: 5000 }).should('exist');
    });

    // Smoke Test 9: Logout functionality works
    it('ST009: User can logout successfully', () => {
        cy.login(testData.user1.email, testData.user1.password);
        cy.logout();
        cy.get('[data-testid="login-title"]', { timeout: 5000 }).should('be.visible');
    });

    // Smoke Test 10: API endpoints respond
    it('ST010: API endpoints are responding', () => {
        cy.login(testData.user1.email, testData.user1.password);

        // Dashboard API
        cy.intercept('GET', '**/api/dashboard').as('dashboardApi');
        cy.visit('/dashboard');
        cy.wait('@dashboardApi', { timeout: 5000 }).should((xhr) => {
            expect(xhr.response.statusCode).to.equal(200);
        });
    });

    afterEach(() => {
        cy.logout();
    });
});
