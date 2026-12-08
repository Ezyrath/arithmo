describe('ÉquaCroisées — End-to-End Verification', () => {
  beforeEach(() => {
    cy.clearLocalStorage()
  })

  it('renders both hidden numbers and operators, supports keypad & hints, and completes a grid to victory', () => {
    cy.visit('/?seed=CYPRESS-EASY-01&difficulty=easy&precedence=standard')

    cy.get('[data-testid="crossmath-board"]').should('be.visible')
    cy.get('[data-cell-kind="number"][data-cell-hidden="true"]').should('have.length.greaterThan', 0)
    cy.get('[data-cell-kind="operator"][data-cell-hidden="true"]').should('have.length.greaterThan', 0)

    // Test theme toggle & zoom comfort buttons
    cy.get('[data-testid="theme-toggle-btn"]').click()
    cy.get('[data-testid="zoom-btn-xlarge"]').click()

    // Test entering a value via keypad, verifying, and undoing
    cy.get('[data-cell-kind="number"][data-cell-hidden="true"]').first().click()
    cy.get('[data-testid="keypad-digit-9"]').click()
    cy.get('[data-testid="keypad-digit-9"]').click()
    cy.get('[data-testid="verify-btn"]').click()
    cy.get('[data-testid="verify-alert"]').should('be.visible')
    cy.get('[data-testid="undo-btn"]').click()
    cy.get('[data-testid="undo-btn"]').click()

    // Solve the entire puzzle step-by-step using the pedagogical hint system
    function solveRemainingWithHints (maxSteps = 15): void {
      cy.get('body').then($body => {
        if ($body.find('[data-testid="victory-alert"]').length > 0) {
          return
        }
        expect(maxSteps, 'Remaining hint steps budget').to.be.greaterThan(0)
        cy.get('[data-testid="hint-btn"]').click()
        cy.get('[data-testid="hint-alert"]').should('be.visible')
        cy.get('[data-testid="reveal-hint-btn"]').click()
        solveRemainingWithHints(maxSteps - 1)
      })
    }

    solveRemainingWithHints()

    cy.get('[data-testid="victory-alert"]').should('be.visible')
    cy.get('[data-testid="total-solved-chip"]').should('contain.text', '1')
  })

  it('switches across all 4 difficulties and precedence modes cleanly', () => {
    cy.visit('/')

    cy.get('[data-testid="difficulty-btn-medium"]').click()
    cy.get('[data-testid="active-difficulty-chip"]').should('contain.text', 'Classique')

    cy.get('[data-testid="difficulty-btn-hard"]').click()
    cy.get('[data-testid="active-difficulty-chip"]').should('contain.text', 'Avancé')

    cy.get('[data-testid="difficulty-btn-expert"]').click()
    cy.get('[data-testid="active-difficulty-chip"]').should('contain.text', 'Grand Maître')

    cy.get('[data-testid="precedence-sequential-btn"]').click()
    cy.get('[data-testid="precedence-banner"]').should('contain.text', 'Ordre de lecture')

    cy.get('[data-testid="daily-challenge-btn"]').click()
    cy.get('[data-testid="active-difficulty-chip"]').should('contain.text', 'Défi du Jour')
  })

  it('configures and generates a multi-page PDF booklet with solutions on the last page', () => {
    cy.visit('/imprimer')

    cy.get('[data-testid="quick-pages-5"]').click()
    cy.get('[data-testid="pdf-summary-box"]')
      .should('contain.text', '10 grilles sur 5 pages')
      .and('contain.text', '1 dernière page dédiée aux solutions complètes')
      .and('contain.text', '6 pages A4')

    // Switch preview to solutions tab
    cy.get('[data-testid="preview-tab-solutions"]').click()
    cy.get('[data-testid="preview-card-1"]').should('contain.text', 'Solution n°1')

    // Trigger PDF generation and verify confirmation alert
    cy.get('[data-testid="download-pdf-btn"]').click()
    cy.get('[data-testid="pdf-generated-confirmation"]')
      .should('be.visible')
      .and('contain.text', '5 p. puzzles + 1 p. solutions')
  })

  it('dynamically switches languages (FR / EN / ES / DE) across UI, live hints, PDF generator, and persists after reload', () => {
    cy.visit('/?seed=CYPRESS-I18N-01&difficulty=easy&precedence=standard')

    // Open a hint in French first
    cy.get('[data-testid="hint-btn"]').click()
    cy.get('[data-testid="hint-alert"]').invoke('text').should('match', /ligne|colonne/)

    // Switch live to English and verify open hint & navigation translate immediately
    cy.get('[data-testid="locale-switcher-btn"]').click()
    cy.get('[data-testid="locale-option-en"]').click()
    cy.get('html').should('have.attr', 'lang', 'en')
    cy.get('[data-testid="nav-play"]').should('contain.text', 'Play Online')
    cy.get('[data-testid="active-difficulty-chip"]').should('contain.text', 'Gentle')
    cy.get('[data-testid="hint-alert"]').invoke('text').should('match', /row|column/)

    // Switch to Deutsch and verify PDF Booklet page & generated localized filename
    cy.get('[data-testid="locale-switcher-btn"]').click()
    cy.get('[data-testid="locale-option-de"]').click()
    cy.get('html').should('have.attr', 'lang', 'de')
    cy.get('[data-testid="nav-print"]').click()
    cy.get('[data-testid="print-page-heading"]').should('contain.text', 'PDF-Rätselheft')
    cy.get('[data-testid="download-pdf-btn"]').click()
    cy.get('[data-testid="pdf-generated-confirmation"]').should('contain.text', '-raetsel-')

    // Switch to Español, reload, and verify persistence
    cy.get('[data-testid="locale-switcher-btn"]').click()
    cy.get('[data-testid="locale-option-es"]').click()
    cy.reload()
    cy.get('html').should('have.attr', 'lang', 'es')
    cy.get('[data-testid="print-page-heading"]').should('contain.text', 'Cuaderno PDF')
  })

  it('supports responsive mobile drawer navigation and displays the rules page', () => {
    cy.viewport(390, 844)
    cy.visit('/')

    cy.get('[data-testid="mobile-burger-btn"]').should('be.visible').click()
    cy.get('[data-testid="mobile-nav-rules"]').should('be.visible').click()

    cy.url().should('include', '/regles')
    cy.get('[data-testid="rules-heading"]').should('contain.text', 'Comment jouer à ÉquaCroisées ?')
  })
})
