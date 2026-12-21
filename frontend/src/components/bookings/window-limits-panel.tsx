'use client'

import { PencilIcon, Settings2Icon, UsersIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import {
	Field,
	FieldDescription,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import {
	BOOKING_STEP_MINUTES_MAX,
	BOOKING_STEP_MINUTES_MIN,
	BOOKING_WINDOW_LIMIT_MAX,
	bookingsApi,
	getBookingsErrorMessage,
	type BookingWindowLimits,
	type MasterBookingWindowLimits,
} from '@/lib/bookings'
import {
	buildStorageKey,
	parsePersistedRecord,
	usePersistentState,
} from '@/lib/storage/local-storage-store'

type MasterLimitDraft = {
	minValue: string
	maxValue: string
}

type GlobalLimitsDraft = {
	globalMin: string
	globalMax: string
	globalStep: string
	timezone: string
}

function parseStringValue(value: unknown): string | null {
	return typeof value === 'string' ? value : null
}

function parseLimitInput(value: string): number | null | 'invalid' {
	const trimmed = value.trim()
	if (trimmed === '') {
		return null
	}
	if (!/^\d+$/.test(trimmed)) {
		return 'invalid'
	}
	const parsed = Number(trimmed)
	return Number.isSafeInteger(parsed) && parsed <= BOOKING_WINDOW_LIMIT_MAX
		? parsed
		: 'invalid'
}

function parseStepInput(value: string): number | 'invalid' {
	const trimmed = value.trim()
	if (!/^\d+$/.test(trimmed)) {
		return 'invalid'
	}
	const parsed = Number(trimmed)
	return Number.isSafeInteger(parsed) &&
		parsed >= BOOKING_STEP_MINUTES_MIN &&
		parsed <= BOOKING_STEP_MINUTES_MAX
		? parsed
		: 'invalid'
}

function MasterWindowLimitsDialog({
	master,
	globalMin,
	globalMax,
	storageKey,
	onClose,
	onUpdated,
}: {
	master: MasterBookingWindowLimits
	globalMin: number
	globalMax: number
	storageKey: string
	onClose: () => void
	onUpdated: (limits: BookingWindowLimits) => void
}) {
	const createDraft = (): MasterLimitDraft => ({
		minValue:
			master.overrideMin === null ? '' : String(master.overrideMin),
		maxValue:
			master.overrideMax === null ? '' : String(master.overrideMax),
	})
	const [draft, setDraft, clearDraft] = usePersistentState<MasterLimitDraft>(
		storageKey,
		createDraft,
		{
			parse: value =>
				parsePersistedRecord(value, createDraft()),
		},
	)
	const { minValue, maxValue } = draft
	const setMinValue = (value: string) =>
		setDraft(current => ({ ...current, minValue: value }))
	const setMaxValue = (value: string) =>
		setDraft(current => ({ ...current, maxValue: value }))
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [isPending, setIsPending] = useState(false)

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		const parsedMin = parseLimitInput(minValue)
		const parsedMax = parseLimitInput(maxValue)
		if (parsedMin === 'invalid' || parsedMax === 'invalid') {
			setErrorMessage(
				`Введите целое число от 0 до ${BOOKING_WINDOW_LIMIT_MAX} или оставьте поле пустым.`,
			)
			return
		}
		const effectiveMin = parsedMin ?? globalMin
		const effectiveMax = parsedMax ?? globalMax
		if (effectiveMin > effectiveMax) {
			setErrorMessage(
				'Минимальное количество окон не может быть больше максимального!',
			)
			return
		}

		setErrorMessage(null)
		setIsPending(true)
		try {
			const updated = await bookingsApi.updateMasterWindowLimits(
				master.masterId,
				{
					minWindowsPerMonth: parsedMin,
					maxWindowsPerMonth: parsedMax,
				},
			)
			toast.add({
				title: 'Лимиты мастера обновлены',
				description: `${master.masterName}: от ${effectiveMin} до ${effectiveMax} окон в месяц.`,
				type: 'success',
			})
			clearDraft()
			onUpdated(updated)
			onClose()
		} catch (error) {
			setErrorMessage(getBookingsErrorMessage(error))
		} finally {
			setIsPending(false)
		}
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open && !isPending) {
					clearDraft()
					onClose()
				}
			}}
		>
			<DialogContent className='sm:max-w-md'>
				<DialogHeader>
					<DialogTitle>Лимиты окон мастера</DialogTitle>
					<DialogDescription>
						Индивидуальные правила для мастера{' '}
						<span className='font-medium text-foreground'>
							{master.masterName}
						</span>
						. Если правило задано, оно имеет приоритет над глобальным.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit} className='flex flex-col gap-4'>
					<div className='rounded-lg border border-border bg-surface-warm/60 px-3 py-2 text-xs text-muted-foreground'>
						Глобальные лимиты салона: от {globalMin} до {globalMax} окон в
						месяц.
					</div>
					<div className='grid gap-4 sm:grid-cols-2'>
						<Field>
							<FieldLabel htmlFor='master-limit-min'>
								Минимум в месяц
							</FieldLabel>
							<Input
								id='master-limit-min'
								name='minWindowsPerMonth'
								type='number'
								inputMode='numeric'
								min={0}
								max={BOOKING_WINDOW_LIMIT_MAX}
								step={1}
								placeholder={`Глобально: ${globalMin}`}
								className='h-10 rounded-lg px-3.5 text-sm'
								value={minValue}
								onChange={event => {
									setMinValue(event.target.value)
									setErrorMessage(null)
								}}
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor='master-limit-max'>
								Максимум в месяц
							</FieldLabel>
							<Input
								id='master-limit-max'
								name='maxWindowsPerMonth'
								type='number'
								inputMode='numeric'
								min={0}
								max={BOOKING_WINDOW_LIMIT_MAX}
								step={1}
								placeholder={`Глобально: ${globalMax}`}
								className='h-10 rounded-lg px-3.5 text-sm'
								value={maxValue}
								onChange={event => {
									setMaxValue(event.target.value)
									setErrorMessage(null)
								}}
							/>
						</Field>
					</div>
					<FieldDescription>
						Оставьте поле пустым, чтобы использовать глобальное значение.
					</FieldDescription>
					<Button
						type='button'
						variant='outline'
						size='sm'
						disabled={isPending}
						onClick={() => {
							setDraft(current => ({
								...current,
								minValue: '',
								maxValue: '',
							}))
							setErrorMessage(null)
						}}
						className='w-fit rounded-lg'
					>
						Сбросить к глобальным
					</Button>
					{errorMessage && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{errorMessage}
						</p>
					)}
					<DialogFooter>
						<Button
							type='button'
							variant='outline'
							disabled={isPending}
							onClick={() => {
								clearDraft()
								onClose()
							}}
						>
							Отмена
						</Button>
						<Button
							type='submit'
							disabled={isPending}
							className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
						>
							{isPending ? 'Сохраняем...' : 'Сохранить'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}

export function WindowLimitsPanel({
	limits,
	storageScope,
	onUpdated,
}: {
	limits: BookingWindowLimits
	storageScope: string
	onUpdated: (limits: BookingWindowLimits) => void
}) {
	const createGlobalDraft = (): GlobalLimitsDraft => ({
		globalMin: String(limits.globalMin),
		globalMax: String(limits.globalMax),
		globalStep: String(limits.bookingStepMinutes),
		timezone: limits.timezone,
	})
	const [globalDraft, setGlobalDraft] = usePersistentState<GlobalLimitsDraft>(
		buildStorageKey(
			'dashboard-bookings',
			storageScope,
			'limits',
			'global-draft',
		),
		createGlobalDraft,
		{
			parse: value =>
				parsePersistedRecord(value, createGlobalDraft()),
		},
	)
	const { globalMin, globalMax, globalStep, timezone } = globalDraft
	const setGlobalMin = (value: string) =>
		setGlobalDraft(current => ({ ...current, globalMin: value }))
	const setGlobalMax = (value: string) =>
		setGlobalDraft(current => ({ ...current, globalMax: value }))
	const setTimezone = (value: string) =>
		setGlobalDraft(current => ({ ...current, timezone: value }))
	const setGlobalStep = (value: string) =>
		setGlobalDraft(current => ({ ...current, globalStep: value }))
	const [globalError, setGlobalError] = useState<string | null>(null)
	const [isGlobalPending, setIsGlobalPending] = useState(false)
	const [editingMasterId, setEditingMasterId] = usePersistentState<
		string | null
	>(
		buildStorageKey(
			'dashboard-bookings',
			storageScope,
			'limits',
			'editing-master',
		),
		null,
		{ parse: parseStringValue },
	)
	const editingMaster = editingMasterId
		? (limits.masters.find(
				master => master.masterId === editingMasterId,
			) ?? null)
		: null

	async function handleGlobalSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isGlobalPending) {
			return
		}

		const parsedMin = parseLimitInput(globalMin)
		const parsedMax = parseLimitInput(globalMax)
		const parsedStep = parseStepInput(globalStep)
		if (!timezone.trim()) {
			setGlobalError('Укажите часовой пояс в формате IANA, например Asia/Yekaterinburg.')
			return
		}
		if (
			parsedMin === 'invalid' ||
			parsedMax === 'invalid' ||
			parsedMin === null ||
			parsedMax === null
		) {
			setGlobalError(
				`Введите целые числа от 0 до ${BOOKING_WINDOW_LIMIT_MAX}.`,
			)
			return
		}
		if (parsedStep === 'invalid') {
			setGlobalError(
				`Введите шаг записи целым числом от ${BOOKING_STEP_MINUTES_MIN} до ${BOOKING_STEP_MINUTES_MAX} минут.`,
			)
			return
		}
		if (parsedMin > parsedMax) {
			setGlobalError(
				'Минимальное количество окон не может быть больше максимального!',
			)
			return
		}

		setGlobalError(null)
		setIsGlobalPending(true)
		try {
			const updated = await bookingsApi.updateGlobalWindowLimits({
				minWindowsPerMonth: parsedMin,
				maxWindowsPerMonth: parsedMax,
				bookingStepMinutes: parsedStep,
				timezone: timezone.trim(),
			})
			setGlobalMin(String(updated.globalMin))
			setGlobalMax(String(updated.globalMax))
			setGlobalStep(String(updated.bookingStepMinutes))
			setTimezone(updated.timezone)
			toast.add({
				title: 'Параметры записи обновлены',
				description: `От ${updated.globalMin} до ${updated.globalMax} окон в месяц, шаг записи — ${updated.bookingStepMinutes} мин.`,
				type: 'success',
			})
			onUpdated(updated)
		} catch (error) {
			setGlobalError(getBookingsErrorMessage(error))
		} finally {
			setIsGlobalPending(false)
		}
	}

	return (
		<>
			<Card className='bg-card/90 shadow-card'>
				<CardHeader>
					<CardTitle className='flex items-center gap-2 font-heading text-base font-semibold'>
						<Settings2Icon
							aria-hidden='true'
							className='size-4 text-primary'
						/>
						Лимиты и шаг записи
					</CardTitle>
					<CardDescription>
						Глобальные границы количества окон в месяц для всех мастеров
						и шаг времени для окон и записей. Индивидуальные правила
						мастера имеют приоритет.
					</CardDescription>
				</CardHeader>
				<CardContent className='flex flex-col gap-5'>
					<form
						onSubmit={handleGlobalSubmit}
						className='flex flex-col gap-3 rounded-xl border border-border bg-surface-warm/50 p-3.5'
					>
						<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
							<Field className='min-w-0'>
								<FieldLabel htmlFor='global-window-min'>
									Глобальный минимум в месяц
								</FieldLabel>
								<Input
									id='global-window-min'
									name='globalMin'
									type='number'
									inputMode='numeric'
									min={0}
									max={BOOKING_WINDOW_LIMIT_MAX}
									step={1}
									className='h-10 rounded-lg px-3.5 text-sm'
									value={globalMin}
									onChange={event => {
										setGlobalMin(event.target.value)
										setGlobalError(null)
									}}
								/>
							</Field>
							<Field className='min-w-0'>
								<FieldLabel htmlFor='global-window-max'>
									Глобальный максимум в месяц
								</FieldLabel>
								<Input
									id='global-window-max'
									name='globalMax'
									type='number'
									inputMode='numeric'
									min={0}
									max={BOOKING_WINDOW_LIMIT_MAX}
									step={1}
									className='h-10 rounded-lg px-3.5 text-sm'
									value={globalMax}
									onChange={event => {
										setGlobalMax(event.target.value)
										setGlobalError(null)
									}}
								/>
							</Field>
							<Field className='min-w-0'>
								<FieldLabel htmlFor='global-window-step'>
									Шаг записи, минут
								</FieldLabel>
								<Input
									id='global-window-step'
									name='bookingStepMinutes'
									type='number'
									inputMode='numeric'
									min={BOOKING_STEP_MINUTES_MIN}
									max={BOOKING_STEP_MINUTES_MAX}
									step={1}
									className='h-10 rounded-lg px-3.5 text-sm'
									value={globalStep}
									onChange={event => {
										setGlobalStep(event.target.value)
										setGlobalError(null)
									}}
								/>
							</Field>
							<Field className='min-w-0'>
								<FieldLabel htmlFor='salon-timezone'>Часовой пояс салона</FieldLabel>
								<Input
									id='salon-timezone'
									name='timezone'
									value={timezone}
									maxLength={100}
									placeholder='Asia/Yekaterinburg'
									onChange={event => {
										setTimezone(event.target.value)
										setGlobalError(null)
									}}
								/>
							</Field>
						</div>
						<p className='text-xs leading-relaxed text-muted-foreground'>
							Шаг задаёт интервал времени для окон мастера и слотов в
							форме записи. Например, при шаге 40 минут окно может
							начинаться в 10:00 и заканчиваться в 10:40, 11:20 или
							12:00.
						</p>
						<div className='flex justify-end'>
							<Button
								type='submit'
								disabled={isGlobalPending}
								className='h-10 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover sm:w-auto'
							>
								{isGlobalPending ? 'Сохраняем...' : 'Сохранить'}
							</Button>
						</div>
					</form>
					{globalError && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{globalError}
						</p>
					)}

					<div className='flex flex-col gap-2.5'>
						<div className='flex items-center justify-between gap-2'>
							<h3 className='flex items-center gap-2 font-heading text-sm font-semibold'>
								<UsersIcon
									aria-hidden='true'
									className='size-4 text-primary'
								/>
								Правила для мастеров
							</h3>
							<Badge variant='secondary'>
								{limits.masters.length}
							</Badge>
						</div>
						{limits.masters.length === 0 ? (
							<p className='rounded-xl border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
								В салоне пока нет мастеров. Добавьте мастеров, чтобы
								настраивать индивидуальные лимиты.
							</p>
						) : (
							<div className='flex flex-col gap-2'>
								{limits.masters.map(master => {
									const hasOverride =
										master.overrideMin !== null ||
										master.overrideMax !== null
									return (
										<div
											key={master.masterId}
											className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'
										>
											<div className='min-w-0'>
												<div className='flex flex-wrap items-center gap-2'>
													<p className='truncate text-sm font-medium'>
														{master.masterName}
													</p>
													<Badge
														variant='outline'
														className={
															hasOverride
																? 'border-primary/25 bg-accent text-accent-foreground'
																: 'text-muted-foreground'
														}
													>
														{hasOverride
															? 'Индивидуально'
															: 'Глобальный лимит'}
													</Badge>
												</div>
												<p className='mt-1 text-xs text-muted-foreground'>
													От {master.effectiveMin} до{' '}
													{master.effectiveMax} окон в месяц
													{hasOverride && (
														<>
															{' '}
															· мин:{' '}
															{master.overrideMin ?? `глобально (${limits.globalMin})`}
															, макс:{' '}
															{master.overrideMax ?? `глобально (${limits.globalMax})`}
														</>
													)}
												</p>
											</div>
											<Button
												type='button'
												size='sm'
												variant='outline'
												onClick={() =>
													setEditingMasterId(
														master.masterId,
													)
												}
												className='rounded-lg'
											>
												<PencilIcon
													aria-hidden='true'
													className='size-3.5'
												/>
												Настроить
											</Button>
										</div>
									)
								})}
							</div>
						)}
					</div>
				</CardContent>
			</Card>

			{editingMaster && (
				<MasterWindowLimitsDialog
					key={editingMaster.masterId}
					master={editingMaster}
					globalMin={limits.globalMin}
					globalMax={limits.globalMax}
					storageKey={buildStorageKey(
						'dashboard-bookings',
						storageScope,
						'limits',
						'master',
						editingMaster.masterId,
					)}
					onClose={() => setEditingMasterId(null)}
					onUpdated={onUpdated}
				/>
			)}
		</>
	)
}
