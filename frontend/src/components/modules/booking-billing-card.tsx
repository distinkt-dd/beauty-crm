'use client'

import { CreditCardIcon, ExternalLinkIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ApiError, api } from '@/lib/api'

const billingPath = '/salons/current/billing'

type Billing = {
	enabled: boolean
	module: 'BOOKINGS'
	activeUntil: string | null
	canCreateBookings: boolean
	renewalAvailable: boolean
	checkoutConfigured: boolean
	priceRub: number
	promoPriceRub: 999
	regularPriceRub: 2999
	promoRemaining: number
	pendingPaymentId: string | null
}

type Checkout = {
	paymentId: string
	confirmationUrl: string | null
}

type Payment = {
	status: 'PENDING' | 'SUCCEEDED' | 'CANCELED'
}

const numberFormat = new Intl.NumberFormat('ru-RU')
const dateFormat = new Intl.DateTimeFormat('ru-RU', {
	dateStyle: 'medium',
	timeStyle: 'short',
})

function amount(value: number) {
	return numberFormat.format(value) + ' ₽'
}

function billingError(error: unknown, fallback: string) {
	return error instanceof ApiError && error.status !== null && error.status < 500
		? error.messages.join(' ')
		: fallback
}

function isCheckoutUrl(value: string) {
	try {
		const url = new URL(value)
		return url.protocol === 'https:' &&
			!url.username && !url.password && !url.port &&
			['yoomoney.ru', 'yookassa.ru'].some(
				domain => url.hostname === domain || url.hostname.endsWith('.' + domain),
			)
	} catch {
		return false
	}
}

export function BookingBillingCard() {
	const [billing, setBilling] = useState<Billing | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [notice, setNotice] = useState<string | null>(null)
	const [busy, setBusy] = useState(false)
	const actionInProgress = useRef(false)

	useEffect(() => {
		const controller = new AbortController()

		api.get<Billing>(billingPath, { signal: controller.signal }).then(
			value => {
				if (!controller.signal.aborted) setBilling(value)
			},
			() => {
				if (!controller.signal.aborted) {
					setError('Не удалось загрузить данные подписки.')
				}
			},
		)

		return () => controller.abort()
	}, [])

	async function run(action: () => Promise<void>, fallback: string) {
		if (actionInProgress.current) return
		actionInProgress.current = true
		setBusy(true)
		setError(null)
		setNotice(null)
		try {
			await action()
		} catch (actionError) {
			setError(billingError(actionError, fallback))
		} finally {
			actionInProgress.current = false
			setBusy(false)
		}
	}

	async function reload() {
		setBilling(await api.get<Billing>(billingPath))
	}

	function startCheckout() {
		return run(async () => {
			const checkout = await api.post<Checkout>(billingPath + '/checkout', {})
			if (checkout.confirmationUrl && isCheckoutUrl(checkout.confirmationUrl)) {
				window.location.assign(checkout.confirmationUrl)
				return
			}
			await reload()
			if (checkout.confirmationUrl) {
				throw new Error('Invalid confirmation URL')
			}
			setNotice('Платёж создан. Проверьте его статус.')
		}, 'Не удалось открыть страницу оплаты. Попробуйте ещё раз.')
	}

	function refreshPayment(paymentId: string) {
		return run(async () => {
			const payment = await api.post<Payment>(
				billingPath + '/payments/' + encodeURIComponent(paymentId) + '/refresh',
				{},
			)
			await reload()
			if (payment.status === 'SUCCEEDED') setNotice('Оплата подтверждена.')
			if (payment.status === 'PENDING') setNotice('ЮKassa ещё не подтвердила платёж.')
			if (payment.status === 'CANCELED') setNotice('Платёж отменён. Можно создать новый.')
		}, 'Не удалось проверить платёж. Попробуйте ещё раз.')
	}

	if (billing && !billing.enabled) return null

	const promo = billing && billing.priceRub < billing.regularPriceRub
	const pendingPaymentId = billing?.pendingPaymentId
	const expiry = billing?.activeUntil ? new Date(billing.activeUntil) : null

	return (
		<section
			id='booking-billing'
			aria-labelledby='booking-billing-title'
			className='flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-primary/20 bg-card p-5 shadow-sm sm:p-6'
		>
			<div className='flex flex-wrap items-start justify-between gap-4'>
				<div className='flex items-start gap-3'>
					<span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
						<CreditCardIcon aria-hidden='true' className='size-5' />
					</span>
					<div>
						<h2 id='booking-billing-title' className='font-heading text-lg font-semibold'>
							Подписка на модуль «Запись клиентов»
						</h2>
						<p className='text-sm text-muted-foreground'>
							Без подписки нельзя создавать записи. Ранее созданные записи остаются доступны.
						</p>
					</div>
				</div>
				{billing && (
					<span className='rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground'>
						{billing.canCreateBookings ? 'Подписка активна' : 'Подписка не активна'}
					</span>
				)}
			</div>
			{billing ? (
				<>
					<div>
						<p className='flex flex-wrap items-baseline gap-2'>
							<span className='font-heading text-2xl font-bold'>{amount(billing.priceRub)}</span>
							{promo && <del className='text-muted-foreground'>{amount(billing.regularPriceRub)}</del>}
							<span className='text-sm text-muted-foreground'>в месяц</span>
						</p>
						{promo && billing.promoRemaining > 0 && (
							<p className='text-sm text-muted-foreground'>
								Акция для первых 30 салонов. Свободных мест: {billing.promoRemaining}.
							</p>
						)}
						{expiry && Number.isFinite(expiry.getTime()) && (
							<p className='mt-1 text-sm text-muted-foreground'>
								{billing.canCreateBookings ? 'Оплачено до' : 'Подписка закончилась'} {dateFormat.format(expiry)}.
							</p>
						)}
					</div>
					{pendingPaymentId && (
						<p className='text-sm text-muted-foreground'>
							Если уже оплатили, нажмите «Проверить платёж».
						</p>
					)}
					<div className='flex flex-wrap gap-2'>
						<Button onClick={() => void startCheckout()} disabled={busy || !billing.checkoutConfigured || (!pendingPaymentId && !billing.renewalAvailable && billing.canCreateBookings)}>
							{pendingPaymentId
								? 'Открыть страницу оплаты'
								: billing.canCreateBookings ? 'Продлить на месяц' : 'Оплатить месяц'}
							<ExternalLinkIcon aria-hidden='true' />
						</Button>
						{pendingPaymentId && (
							<Button
								variant='outline'
								onClick={() => void refreshPayment(pendingPaymentId)}
								disabled={busy || !billing.checkoutConfigured}
							>
								Проверить платёж
							</Button>
						)}
					</div>
					{!billing.checkoutConfigured ? (
						<p className='text-sm text-muted-foreground'>Тестовый магазин пока не подключён.</p>
					) : billing.canCreateBookings && !billing.renewalAvailable && !pendingPaymentId ? (
						<p className='text-sm text-muted-foreground'>Продление откроется за 7 дней до окончания подписки.</p>
					) : null}
					<p className='text-xs text-muted-foreground'>Тестовая оплата через ЮKassa. Без списаний и автопродления.</p>
				</>
			) : error ? (
				<Button
					className='self-start'
					variant='outline'
					disabled={busy}
					onClick={() => void run(reload, 'Не удалось загрузить данные подписки.')}
				>
					Повторить
				</Button>
			) : (
				<Spinner className='size-5 text-muted-foreground' />
			)}
			{notice && <p role='status' className='text-sm text-foreground'>{notice}</p>}
			{error && <p role='alert' className='text-sm text-destructive'>{error}</p>}
		</section>
	)
}
