// Custom Commands - Reusable Test Steps

Cypress.Commands.add('login', (email, password) => {
    cy.visit('/login');
    cy.get('input[data-testid="email-input"]').type(email);
    cy.get('input[data-testid="password-input"]').type(password);
    cy.get('button[data-testid="login-btn"]').click();
    cy.get('[data-testid="dashboard-header"]', { timeout: 10000 }).should('be.visible');
});

Cypress.Commands.add('getBalance', () => {
    return cy.get('[data-testid="account-balance"]')
        .invoke('text')
        .then((text) => {
            const balanceValue = parseFloat(text.replace(/[^\d.-]/g, ''));
            return balanceValue;
        });
});

Cypress.Commands.add('navigateToTransfer', () => {
    cy.get('[data-testid="nav-transfer"]').click();
    cy.get('[data-testid="transfer-form"]', { timeout: 8000 }).should('be.visible');
});

Cypress.Commands.add('performTransfer', (recipientAccount, amount, description = 'Test Transfer') => {
    cy.get('input[data-testid="recipient-account"]').type(recipientAccount);
    cy.get('input[data-testid="transfer-amount"]').type(amount);
    cy.get('textarea[data-testid="transfer-description"]').type(description);
    cy.get('button[data-testid="submit-transfer-btn"]').click();
    cy.get('[data-testid="transfer-success-message"]', { timeout: 8000 }).should('be.visible');
});

Cypress.Commands.add('logout', () => {
    cy.get('[data-testid="nav-menu"]').click();
    cy.get('[data-testid="logout-option"]').click();
    cy.get('[data-testid="login-title"]', { timeout: 5000 }).should('be.visible');
});

Cypress.Commands.add('checkTransactionLog', (expectedTransactionId) => {
    cy.get('[data-testid="transaction-history-tab"]').click();
    cy.get(`[data-testid="transaction-${expectedTransactionId}"]`)
        .should('be.visible')
        .and('contain', 'Completed');
});
