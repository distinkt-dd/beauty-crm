import { defineConfig } from '@playwright/test'

const database = process.env.E2E_DATABASE_URL
const url = database ? new URL(database) : undefined
if (
    !url ||
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.search !== '' ||
    !/^\/[a-z0-9_]+_(?:test|e2e)$/i.test(url.pathname)
) {
    throw new Error('Browser tests require E2E_DATABASE_URL pointing to local PostgreSQL with an _e2e or _test database.')
}

const apiUrl = 'http://localhost:3911'
const webUrl = 'http://localhost:5173'

export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    workers: 1,
    timeout: 90_000,
    expect: { timeout: 20_000 },
    use: {
        baseURL: webUrl,
        browserName: 'chromium',
        channel: process.env.E2E_CHROMIUM_CHANNEL || undefined,
        trace: 'retain-on-failure',
    },
    webServer: [
        {
            command: 'node dist/main.js',
            cwd: '../backend',
            url: apiUrl,
            reuseExistingServer: false,
            timeout: 60_000,
            env: {
                DATABASE_URL: database!,
                JWT_SECRET: 'browser-e2e-only-secret-never-deploy',
                NODE_ENV: 'test',
                PORT: '3911',
                CORS_ORIGINS: webUrl,
            },
        },
        {
            command: 'node node_modules/next/dist/bin/next dev --hostname localhost --port 5173',
            url: webUrl,
            reuseExistingServer: false,
            timeout: 180_000,
            env: {
                API_URL: apiUrl,
                NEXT_PUBLIC_API_URL: apiUrl,
            },
        },
    ],
})
