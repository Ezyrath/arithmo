#!/usr/bin/env node

import { spawn } from 'node:child_process'
import http from 'node:http'
import net from 'node:net'

const PORT = 3005
const HOST = '127.0.0.1'
const children = []

function cleanup () {
  for (const child of children) {
    try {
      if (child.pid) {
        process.kill(-child.pid, 'SIGTERM')
      }
    } catch {
      try {
        child.kill('SIGTERM')
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

process.on('SIGINT', () => {
  cleanup()
  process.exit(1)
})
process.on('SIGTERM', () => {
  cleanup()
  process.exit(1)
})

function waitPort (port, host = HOST, timeout = 30_000) {
  const start = Date.now()
  return new Promise((resolve, reject) => {
    function check () {
      const sock = net.connect(port, host, () => {
        sock.destroy()
        resolve()
      })
      sock.on('error', () => {
        if (Date.now() - start > timeout) {
          reject(new Error(`Timeout waiting for port ${port}`))
        } else {
          setTimeout(check, 200)
        }
      })
    }
    check()
  })
}

function waitHttp (url, timeout = 30_000) {
  const start = Date.now()
  return new Promise((resolve, reject) => {
    function check () {
      http.get(url, res => {
        if (res.statusCode && res.statusCode < 500) {
          resolve()
        } else {
          retry()
        }
      }).on('error', retry)
    }
    function retry () {
      if (Date.now() - start > timeout) {
        reject(new Error(`Timeout waiting for ${url}`))
      } else {
        setTimeout(check, 200)
      }
    }
    check()
  })
}

async function main () {
  try {
    console.log(`[E2E Runner] Starting Vite on http://${HOST}:${PORT}...`)
    const vite = spawn('npx', ['vite', '--port', String(PORT), '--host', HOST, '--strictPort'], {
      detached: true,
      stdio: 'ignore',
      env: process.env,
    })
    children.push(vite)

    await waitPort(PORT)
    await waitHttp(`http://${HOST}:${PORT}`)
    console.log('[E2E Runner] Vite is ready! Running Cypress E2E suite...')

    const cypressArgs = ['cypress', 'run', ...process.argv.slice(2)]
    const cypress = spawn('npx', cypressArgs, {
      stdio: 'inherit',
      env: {
        ...process.env,
        CYPRESS_BASE_URL: `http://${HOST}:${PORT}`,
      },
    })

    const exitCode = await new Promise(resolve => {
      cypress.on('exit', code => resolve(code ?? 0))
    })

    cleanup()
    process.exit(exitCode)
  } catch (error) {
    console.error('[E2E Runner] Fatal error:', error)
    cleanup()
    process.exit(1)
  }
}

main()
