import { randomInt, randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

const api = 'http://localhost:3911'
const billingUrl = api + '/salons/current/billing'
const web = 'http://localhost:5173'
const hostedCheckout = 'https://yoomoney.ru/api-pages/v2/payment-confirm/epl?orderId=browser-test'

test('owner sees the promo, returns from checkout, and confirms the module subscription', async ({ request, page }) => {
    const email = 'billing-' + randomUUID() + '@example.test'
    const password = 'Browser-E2E-only-123!'
    const registration = await request.post(api + '/auth/register', {
        data: { email, password, phone: '+798' + randomInt(1_000_000, 9_999_900) },
    })
    expect(registration.status(), await registration.text()).toBe(201)
    const login = await fetch(api + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    })
    expect(login.status).toBe(200)
    const entry = login.headers.getSetCookie().find(header => header.startsWith('access_token='))
    expect(entry).toBeDefined()
    const setup = await request.post(api + '/profile/setup', {
        headers: { Authorization: 'Bearer ' + entry!.split(';')[0].slice('access_token='.length) },
        data: { role: 'OWNER', name: 'Billing Owner', salonName: 'Browser billing salon' },
    })
    expect(setup.status(), await setup.text()).toBe(201)

    let active = false
    let pending = false
    const paymentId = randomUUID()
    await page.route(billingUrl + '**', async route => {
        const url = route.request().url()
        const method = route.request().method()
        const headers = {
            'access-control-allow-origin': web,
            'access-control-allow-credentials': 'true',
            'access-control-allow-headers': 'content-type, x-csrf-token',
            'access-control-allow-methods': 'GET, POST, OPTIONS',
        }
        if (method === 'OPTIONS') return route.fulfill({ status: 204, headers })
        if (url === billingUrl && method === 'GET') {
            return route.fulfill({
                headers, json: {
                    enabled: true, module: 'BOOKINGS', priceRub: 999, promoPriceRub: 999,
                    regularPriceRub: 2999, promoRemaining: 30, canCreateBookings: active,
                    checkoutConfigured: true, renewalAvailable: !active,
                    activeUntil: active ? '2099-12-01T10:00:00Z' : null,
                    pendingPaymentId: pending ? paymentId : null,
                },
            })
        }
        if (url === billingUrl + '/checkout' && method === 'POST') {
            pending = true
            return route.fulfill({ headers, json: { paymentId, confirmationUrl: hostedCheckout } })
        }
        if (url === billingUrl + '/payments/' + paymentId + '/refresh' && method === 'POST') {
            active = true
            pending = false
            return route.fulfill({ headers, json: { status: 'SUCCEEDED' } })
        }
        return route.abort()
    })
    // Never call a payment provider from this browser test.
    await page.route('https://yoomoney.ru/**', route =>
        route.fulfill({
            status: 302,
            headers: { location: web + '/dashboard/modules' },
        }),
    )

    await page.goto('/login')
    await page.locator('#login-email').fill(email)
    await page.locator('#login-password').fill(password)
    await page.getByRole('button', { name: 'Войти', exact: true }).click()
    await expect(page).toHaveURL(/\/dashboard/)
    await page.goto('/dashboard/modules')

    const billing = page.getByRole('region', { name: 'Подписка на модуль «Запись клиентов»' })
    await expect(billing.getByText('999 ₽', { exact: true })).toBeVisible()
    await expect(billing.getByText('Подписка не активна')).toBeVisible()
    await billing.getByRole('button', { name: 'Оплатить месяц' }).click()
    await billing.getByRole('button', { name: 'Проверить платёж' }).click()
    await expect(billing.getByRole('status')).toHaveText('Оплата подтверждена.')
    await expect(billing.getByText('Подписка активна', { exact: true })).toBeVisible()
    await expect(billing.getByRole('button', { name: 'Продлить на месяц' })).toBeDisabled()
})
