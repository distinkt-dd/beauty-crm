import { randomInt, randomUUID } from 'node:crypto'
import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test'

const api = 'http://localhost:3911'
const cabinet = '/salons/current'
const password = 'Browser-E2E-only-123!'

async function expectStatus(response: APIResponse, status: number) {
    const body = await response.text()
    expect(response.status(), body).toBe(status)
    return body ? JSON.parse(body) : undefined
}

async function register(request: APIRequestContext, email: string, phone: string) {
    await expectStatus(await request.post(api + '/auth/register', { data: { email, phone, password } }), 201)
    const login = await fetch(api + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
    expect(login.status).toBe(200)
    const entry = login.headers.getSetCookie().find((header) => header.startsWith('access_token='))
    expect(entry).toBeDefined()
    return { Authorization: 'Bearer ' + entry!.split(';')[0].slice('access_token='.length) }
}

test('customer resumes a draft, books a real slot, manages it by access code, and the owner sees it in the journal', async ({ request, page }) => {
    const suffix = randomUUID().slice(0, 8)
    const basePhone = randomInt(1_000_000, 9_999_900)
    const phone = (offset: number) => '+799' + (basePhone + offset).toString()
    const email = 'owner-' + suffix + '@example.test'
    const owner = await register(request, email, phone(1))
    const masterName = 'Browser Master'
    const salonName = 'Browser salon ' + suffix
    const serviceName = 'Browser service'
    const clientName = 'Browser customer ' + suffix

    const profile = await expectStatus(await request.post(api + '/profile/setup', {
        headers: owner, data: { role: 'OWNER', name: 'Browser Owner', salonName },
    }), 201)
    const salonId = profile.salon.id as string
    const master = await register(request, 'master-' + suffix + '@example.test', phone(2))
    const joined = await expectStatus(await request.post(api + '/profile/setup', {
        headers: master, data: { role: 'MASTER', name: masterName, salonId, joinMode: 'REQUEST' },
    }), 201)
    await expectStatus(await request.post(api + cabinet + '/join-requests/' + joined.joinRequest.id + '/approve', {
        headers: owner,
    }), 204)
    const masters = await expectStatus(await request.get(api + cabinet + '/masters', { headers: owner }), 200)
    expect(masters).toHaveLength(1)
    const masterId = masters[0].id as string

    const catalog = await expectStatus(await request.get(api + '/modules'), 200)
    const booking = (catalog as { id: string; status: string }[]).find((module) => module.status === 'AVAILABLE')
    expect(booking).toBeDefined()
    await expectStatus(await request.post(api + '/modules/salons/' + salonId, {
        headers: owner, data: { moduleId: booking!.id },
    }), 201)
    await expectStatus(await request.post(api + cabinet + '/services', {
        headers: owner, data: { name: serviceName, price: 1800, durationMinutes: 60 },
    }), 201)

    const now = new Date()
    const visit = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 15, 12))
    const date = visit.toISOString().slice(0, 10)
    await expectStatus(await request.post(api + cabinet + '/booking-windows', {
        headers: owner, data: { masterId, date, startTime: '10:00', endTime: '13:00' },
    }), 201)

    await page.goto('/booking/' + profile.salon.slug)
    const clientInput = page.locator('#public-client-name')
    await clientInput.fill(clientName)
    await page.reload()
    await expect(clientInput).toHaveValue(clientName)
    await page.locator('#public-client-phone').fill(phone(3))
    await page.locator('#public-service').click()
    await page.getByRole('option', { name: new RegExp(serviceName) }).click()
    await page.locator('#public-master').click()
    await page.getByRole('option', { name: masterName }).click()

    const dateLabel = visit.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    const dateButton = page.getByRole('button', { name: dateLabel, exact: true })
    await expect(page.getByRole('heading', { name: 'Выберите дату и время' })).toBeVisible()
    for (let attempt = 0; attempt < 2 && !(await dateButton.count()); attempt++) {
        await page.getByRole('button', { name: 'Следующий месяц' }).click()
        await expect(page.getByRole('heading', { name: 'Выберите дату и время' })).toBeVisible()
    }
    await dateButton.click()
    // 12:30 falls inside the window, but the 60-minute visit ends after 13:00.
    const shortSlot = page.getByRole('button', { name: '12:30', exact: true })
    await expect(shortSlot.and(page.locator(':enabled'))).toHaveCount(0)
    await page.getByRole('button', { name: '10:00', exact: true }).click()
    const created = page.waitForResponse((response) =>
        response.request().method() === 'POST' && response.url().endsWith('/bookings'),
    )
    await page.getByRole('button', { name: 'Записаться', exact: true }).click()
    expect((await created).status()).toBe(201)
    await expect(page.getByText('Вы записаны!', { exact: true })).toBeVisible()


    const receipt = page.locator('#public-booking-receipt')
    await expect(receipt).toHaveValue(/^[-0-9a-f]+\.[A-Za-z0-9_-]+$/)
    const accessCode = await receipt.inputValue()
    await page.reload()
    await expect(receipt).toHaveCount(0)
    await page.locator('#public-access-code').fill(accessCode)
    await page.getByRole('button', { name: 'Найти', exact: true }).click()

    await page.getByRole('button', { name: 'Перенести', exact: true }).click()
    const reschedule = page.getByRole('dialog', { name: 'Перенести запись' })
    await reschedule.getByRole('button', { name: '11:30', exact: true }).click()
    const moved = page.waitForResponse((response) =>
        response.request().method() === 'PATCH' && /\/bookings\//.test(response.url()),
    )
    await reschedule.getByRole('button', { name: 'Перенести запись', exact: true }).click()
    expect((await moved).status()).toBe(200)
    await expect(page.getByText('Запись перенесена', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Отменить', exact: true }).click()
    const cancellation = page.getByRole('alertdialog', { name: 'Отменить запись?' })
    const cancelled = page.waitForResponse((response) =>
        response.request().method() === 'PATCH' && /\/bookings\//.test(response.url()),
    )
    await cancellation.getByRole('button', { name: 'Отменить запись', exact: true }).click()
    expect((await cancelled).status()).toBe(200)
    await expect(page.getByText('Запись отменена', { exact: true })).toBeVisible()

    await page.goto('/login')
    await page.locator('#login-email').fill(email)
    await page.locator('#login-password').fill(password)
    await page.getByRole('button', { name: 'Войти', exact: true }).click()
    await expect(page).toHaveURL(/\/dashboard/)
    await page.goto('/dashboard/bookings')
    await expect(page.getByText(clientName, { exact: true })).toBeVisible()
})
