// Cypress E2E global support & clean console enforcement

const capturedConsoleErrors: string[] = []

Cypress.on('uncaught:exception', err => {
  if (
    err.message.includes('ResizeObserver loop completed with undelivered notifications')
    || err.message.includes('ResizeObserver loop limit exceeded')
  ) {
    return false
  }
})

Cypress.on('window:before:load', win => {
  const style = win.document.createElement('style')
  style.id = 'cypress-disable-animations'
  style.innerHTML = `
    *, *::before, *::after {
      transition-duration: 0s !important;
      animation-duration: 0s !important;
      transition-delay: 0s !important;
      animation-delay: 0s !important;
    }
    .v-overlay__scrim {
      display: none !important;
      pointer-events: none !important;
    }
  `
  win.document.head.append(style)

  const origError = win.console.error.bind(win.console)
  win.console.error = (...args: unknown[]) => {
    const msg = args.map(String).join(' ')
    capturedConsoleErrors.push(msg)
    origError(...args)
  }
})

beforeEach(() => {
  capturedConsoleErrors.length = 0
})

afterEach(() => {
  expect(capturedConsoleErrors, 'Browser console errors must be empty').to.deep.equal([])
})
