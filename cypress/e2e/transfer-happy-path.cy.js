// CredPal Transfer - Happy Path E2E Test
// Scenario: Login → Check Balance → Transfer $100 → Verify Updated Balances + Transaction Log
// Data-driven test using 2 different users (John Smith sends to Jane Doe)

describe('CredPal Transfer Feature - Happy Path E2E', () => {
    let testData;

    before(() => {
        cy.fixture('users').then((data) => {
            testData = data;
        });
    });

    // Test Case 1: User1 (John) transfers $100 to User2 (Jane)
    it('TC001: User1 successfully transfers $100 to User2 and verifies balances', () => {
        // Step 1: Login as User1 (John Smith)
        cy.login(testData.user1.email, testData.user1.password);

        // Step 2: Verify dashboard loads and get initial balance
        cy.get('[data-testid="dashboard-header"]').should('contain', 'Dashboard');
        cy.get('[data-testid="username-display"]').should('contain', 'John Smith'); // ASSERTION 1

        // Step 3: Get User1's balance before transfer
        cy.getBalance().then((initialBalance) => {
            expect(initialBalance).to.equal(testData.user1.initialBalance); // ASSERTION 2

            // Step 4: Navigate to transfer page
            cy.navigateToTransfer();
            cy.get('[data-testid="transfer-form"]').should('be.visible');

            // Step 5: Perform transfer
            cy.performTransfer(
                testData.recipientAccount,
                testData.transferAmount,
                'Monthly allowance'
            );

            // Step 6: Verify success message
            cy.get('[data-testid="transfer-success-message"]')
                .should('contain', 'Transfer completed successfully'); // ASSERTION 3

            // Step 7: Navigate back to dashboard and verify balance decreased
            cy.get('[data-testid="nav-dashboard"]').click();
            cy.getBalance().then((updatedBalance) => {
                const expectedBalance = initialBalance - testData.transferAmount;
                expect(updatedBalance).to.equal(expectedBalance); // ASSERTION 4
            });

            // Step 8: Check transaction log
            cy.checkTransactionLog('TXN001');
            cy.get('[data-testid="transaction-TXN001"]').within(() => {
                cy.contains('Completed').should('be.visible'); // ASSERTION 5
                cy.contains(`$${testData.transferAmount}`).should('be.visible'); // ASSERTION 6
            });
        });
    });

    // Test Case 2: User2 (Jane) logs in and verifies credit received
    it('TC002: User2 receives transfer and verifies updated balance and transaction', () => {
        // Step 1: Login as User2 (Jane Doe)
        cy.login(testData.user2.email, testData.user2.password);

        // Step 2: Verify dashboard loads correctly
        cy.get('[data-testid="username-display"]').should('contain', 'Jane Doe'); // ASSERTION 1

        // Step 3: Get User2's balance after receiving transfer
        cy.getBalance().then((updatedBalance) => {
            const expectedBalance = testData.user2.initialBalance + testData.transferAmount;
            expect(updatedBalance).to.equal(expectedBalance); // ASSERTION 2

            // Step 4: Navigate to transaction history
            cy.get('[data-testid="transaction-history-tab"]').click();
            cy.get('[data-testid="transaction-list"]').should('be.visible');

            // Step 5: Verify incoming transaction
            cy.get('[data-testid="transaction-TXN001"]').within(() => {
                cy.contains('John Smith').should('be.visible'); // ASSERTION 3
                cy.contains(`+$${testData.transferAmount}`).should('be.visible'); // ASSERTION 4
                cy.contains('Received').should('be.visible'); // ASSERTION 5
            });
        });
    });

    // Test Case 3: Data-driven approach - Test with different amounts
    const transferAmounts = [50, 100];

    transferAmounts.forEach((amount) => {
        it(`TC003: Transfer $${amount} validates correct calculations`, () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.getBalance().then((initialBalance) => {
                cy.navigateToTransfer();
                cy.performTransfer(testData.recipientAccount, amount, `Test transfer $${amount}`);

                cy.get('[data-testid="transfer-confirmation"]').within(() => {
                    cy.contains(`$${amount}`).should('be.visible'); // ASSERTION 1
                    cy.get('[data-testid="final-balance"]').should('contain',
                        initialBalance - amount); // ASSERTION 2
                });
            });
        });
    });

    afterEach(() => {
        // Logout after each test
        cy.logout();
    });
});
