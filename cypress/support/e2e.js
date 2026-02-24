import './commands';

// Global error handling
Cypress.on('uncaught:exception', (err, runnable) => {
    // Return false to prevent Cypress from failing the test
    // on certain exceptions that we expect during testing
    if (err.message.includes('Network request')) {
        return false;
    }
    return true;
});

beforeEach(() => {
    // Optional: Clear cookies/session before each test
    cy.clearCookies();
});
