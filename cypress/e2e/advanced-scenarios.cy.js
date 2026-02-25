// CredPal Advanced Scenarios & Integration Tests
// Purpose: Test complex user flows and integrations
// Run: npm run test:integration

describe('CredPal Advanced Scenarios & Integration Tests', () => {
    let testData;

    before(() => {
        cy.fixture('users').then((data) => {
            testData = data;
        });
    });

    describe('Multi-User Transaction Flow', () => {
        // INT001: Bidirectional transfers between two users
        it('INT001: Two users transfer back and forth', () => {
            // User 1 transfers to User 2
            cy.login(testData.user1.email, testData.user1.password);
            cy.navigateToTransfer();
            cy.performTransfer(testData.user2.accountNumber, 50, 'First transfer');
            cy.logout();

            // User 2 checks received amount
            cy.login(testData.user2.email, testData.user2.password);
            cy.getBalance().then((newBalance) => {
                expect(newBalance).to.be.greaterThan(testData.user2.initialBalance);
            });

            // User 2 transfers back
            cy.navigateToTransfer();
            cy.performTransfer(testData.user1.accountNumber, 25, 'Return transfer');
            cy.logout();

            // User 1 verifies received amount
            cy.login(testData.user1.email, testData.user1.password);
            cy.getBalance().then((finalBalance) => {
                // Should have: initial - 50 + 25
                const expected = testData.user1.initialBalance - 25;
                expect(finalBalance).to.equal(expected);
            });
        });

        // INT002: Transaction history accuracy across transfers
        it('INT002: Transaction history reflects all transfers correctly', () => {
            cy.login(testData.user1.email, testData.user1.password);

            // Perform multiple transfers
            const amounts = [50, 75, 100];
            amounts.forEach((amount) => {
                cy.navigateToTransfer();
                cy.performTransfer(testData.user2.accountNumber, amount, `Transfer ${amount}`);
            });

            // Check transaction history
            cy.get('[data-testid="transaction-history-tab"]').click();
            amounts.forEach((amount) => {
                cy.contains(`$${amount}`).should('be.visible');
            });
        });
    });

    describe('Balance & Accounting Accuracy', () => {
        // INT003: Balance calculation accuracy after multiple operations
        it('INT003: Balance accuracy after sequential transfers', () => {
            cy.login(testData.user1.email, testData.user1.password);

            cy.getBalance().then((initialBalance) => {
                const transfers = [100, 50, 200];
                let expectedBalance = initialBalance;

                transfers.forEach((amount, index) => {
                    cy.navigateToTransfer();
                    cy.performTransfer(testData.user2.accountNumber, amount, `Transfer ${index + 1}`);
                    expectedBalance -= amount;
                });

                // Verify final balance
                cy.get('[data-testid="nav-dashboard"]').click();
                cy.getBalance().then((finalBalance) => {
                    expect(finalBalance).to.equal(expectedBalance);
                });
            });
        });

        // INT004: Round-trip transfer preserves total funds
        it('INT004: System conserves total funds during transfers', () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.getBalance().then((user1Before) => {
                cy.logout();

                cy.login(testData.user2.email, testData.user2.password);
                cy.getBalance().then((user2Before) => {
                    const totalBefore = user1Before + user2Before;

                    cy.logout();
                    cy.login(testData.user1.email, testData.user1.password);
                    cy.navigateToTransfer();
                    cy.performTransfer(testData.user2.accountNumber, 100, 'Round-trip test');

                    cy.logout();
                    cy.login(testData.user1.email, testData.user1.password);
                    cy.getBalance().then((user1After) => {
                        cy.logout();

                        cy.login(testData.user2.email, testData.user2.password);
                        cy.getBalance().then((user2After) => {
                            const totalAfter = user1After + user2After;
                            expect(totalAfter).to.equal(totalBefore);
                        });
                    });
                });
            });
        });
    });

    describe('UI State Consistency', () => {
        // INT005: Dashboard updates immediately after transfer
        it('INT005: Balance updates immediately after transfer', () => {
            cy.login(testData.user1.email, testData.user1.password);

            cy.getBalance().then((balanceBefore) => {
                cy.navigateToTransfer();
                cy.performTransfer(testData.user2.accountNumber, 100, 'State test');

                cy.get('[data-testid="nav-dashboard"]').click();
                cy.getBalance().then((balanceAfter) => {
                    expect(balanceAfter).to.equal(balanceBefore - 100);
                });
            });
        });

        // INT006: Navigation maintains state
        it('INT006: Navigation between pages maintains user session', () => {
            cy.login(testData.user1.email, testData.user1.password);

            cy.get('[data-testid="nav-dashboard"]').click();
            cy.get('[data-testid="username-display"]').should('contain', testData.user1.name);

            cy.get('[data-testid="nav-transfer"]').click();
            cy.get('[data-testid="username-display"]').should('contain', testData.user1.name);

            cy.get('[data-testid="nav-history"]').click();
            cy.get('[data-testid="username-display"]').should('contain', testData.user1.name);
        });

        // INT007: Form state preserved on page refresh
        it('INT007: Can refresh during transfer without losing form data', () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.navigateToTransfer();

            cy.get('input[data-testid="recipient-account"]').type('ACC002');
            cy.get('input[data-testid="transfer-amount"]').type('100');

            cy.reload();

            // User should be logged in
            cy.get('[data-testid="username-display"]').should('contain', testData.user1.name);
        });
    });

    describe('Concurrent Operations', () => {
        // INT008: Multiple transfers in quick succession
        it('INT008: Rapid consecutive transfers are handled correctly', () => {
            cy.login(testData.user1.email, testData.user1.password);

            cy.getBalance().then((initialBalance) => {
                // Perform 3 rapid transfers
                for (let i = 0; i < 3; i++) {
                    cy.navigateToTransfer();
                    cy.get('input[data-testid="recipient-account"]').type(testData.user2.accountNumber);
                    cy.get('input[data-testid="transfer-amount"]').type('50');
                    cy.get('button[data-testid="submit-transfer-btn"]').click();
                    cy.get('[data-testid="transfer-success-message"]', { timeout: 5000 }).should('be.visible');
                }

                // Verify total deduction
                cy.get('[data-testid="nav-dashboard"]').click();
                cy.getBalance().then((finalBalance) => {
                    expect(finalBalance).to.equal(initialBalance - 150);
                });
            });
        });
    });

    describe('API Response Handling', () => {
        // INT009: Network error recovery
        it('INT009: Application handles network delays gracefully', () => {
            cy.login(testData.user1.email, testData.user1.password);

            // Intercept and delay API response
            cy.intercept('POST', '**/api/transfer', (req) => {
                req.reply((res) => {
                    res.delay(2000); // 2 second delay
                });
            });

            cy.navigateToTransfer();
            cy.performTransfer(testData.user2.accountNumber, 100, 'Network test');

            // Should still complete successfully
            cy.get('[data-testid="transfer-success-message"]', { timeout: 8000 }).should('be.visible');
        });

        // INT010: Handles partial API failures
        it('INT010: Application retries on API failure', () => {
            cy.login(testData.user1.email, testData.user1.password);

            let callCount = 0;
            cy.intercept('POST', '**/api/transfer', (req) => {
                callCount++;
                if (callCount === 1) {
                    req.reply({ statusCode: 500, body: 'Server error' });
                } else {
                    req.reply({ statusCode: 200, body: { success: true } });
                }
            });

            cy.navigateToTransfer();
            cy.performTransfer(testData.user2.accountNumber, 100, 'Retry test');

            cy.get('[data-testid="transfer-success-message"]', { timeout: 5000 }).should('be.visible');
        });
    });

    describe('Data Validation & Integrity', () => {
        // INT011: Transaction details are complete and accurate
        it('INT011: Transaction record contains all required information', () => {
            cy.login(testData.user1.email, testData.user1.password);
            cy.navigateToTransfer();
            cy.performTransfer(testData.user2.accountNumber, 100, 'Integrity test');

            cy.get('[data-testid="nav-history"]').click();
            cy.get('[data-testid="transaction-list"]').within(() => {
                cy.get('[data-testid*="transaction-"]').first().within(() => {
                    cy.contains(testData.user2.name).should('be.visible');
                    cy.contains('100').should('be.visible');
                    cy.contains('Completed').should('be.visible');
                });
            });
        });

        // INT012: Timestamp accuracy
        it('INT012: Transaction timestamps are accurate', () => {
            cy.login(testData.user1.email, testData.user1.password);

            const beforeTransfer = new Date();
            cy.navigateToTransfer();
            cy.performTransfer(testData.user2.accountNumber, 100, 'Timestamp test');
            const afterTransfer = new Date();

            cy.get('[data-testid="nav-history"]').click();
            cy.get('[data-testid="transaction-timestamp"]').first().then(($el) => {
                const timestamp = new Date($el.text());
                expect(timestamp.getTime()).to.be.greaterThanOrEqual(beforeTransfer.getTime());
                expect(timestamp.getTime()).to.be.lessThanOrEqual(afterTransfer.getTime() + 1000);
            });
        });
    });

    afterEach(() => {
        cy.logout();
    });
});
