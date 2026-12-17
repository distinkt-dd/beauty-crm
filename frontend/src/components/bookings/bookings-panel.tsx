'use client'

import {
	BlocksIcon,
	CalendarDaysIcon,
	CheckCircle2Icon,
	Clock3Icon,
	DatabaseIcon,
	PlusIcon,
	SparklesIcon,
	UnplugIcon,
} from 'lucide-react'
import Link from 'next/link'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Underline } from '@/components/landing/shared/underline'
import { Badge } from '@/components/ui/badge'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { useBookings, type BookingStatus } from '@/lib/bookings'
import { useModules } from '@/lib/modules'
import { cn } from '@/lib/utils'

const statusMeta: Record<
	BookingStatus,
	{ label: string; className: string }
> = {
	created: {
		label: 'Ожидает',
		className: 'border-border bg-card text-foreground',
	},
	confirmed: {
		label: 'Подтверждена',
		className: 'border-transparent bg-info-soft text-info',
	},
	completed: {
		label: 'Завершена',
		className: 'border-transparent bg-success-soft text-success',
	},
	cancelled: {
		label: 'Отменена',
		className: 'border-transparent bg-destructive/10 text-destructive',
	},
	no_show: {
		label: 'Неявка',
		className: 'border-transparent bg-warning-soft text-warning-foreground',
	},
}

const MONTHS = [
	'января',
	'февраля',
	'марта',
	'апреля',
	'мая',
	'июня',
	'июля',
	'августа',
	'сентября',
	'октября',
	'ноября',
	'декабря',
] as const

function formatBookingDate(date: string): string {
	const [, month, day] = date.split('-')
	const monthLabel = MONTHS[Number(month) - 1] ?? ''
	return `${Number(day)} ${monthLabel}`
}

export function BookingsPanel() {
	const { hydrated: modulesHydrated, isConnected } = useModules()
	const { bookings, hydrated: bookingsHydrated, addTestBooking } =
		useBookings()

	if (!modulesHydrated || !bookingsHydrated) {
		return (
			<div className='flex flex-1 items-center justify-center py-20'>
				<Spinner className='size-5 text-muted-foreground' />
			</div>
		)
	}

	if (!isConnected('booking')) {
		return (
			<section className='relative isolate overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-r from-accent/60 via-surface-warm/80 to-accent/40 p-6 text-center shadow-sm sm:p-10'>
				<div
					aria-hidden='true'
					className='pointer-events-none absolute inset-0 -z-10'
				>
					<div className='absolute -top-24 -left-20 size-64 rounded-full bg-primary/15 blur-3xl' />
					<div className='absolute -right-20 -bottom-24 size-72 rounded-full bg-primary/10 blur-3xl' />
					<div className='landing-dot-grid landing-dot-grid-fade absolute -top-6 -right-10 size-56 opacity-60' />
					<SparklesIcon className='landing-float absolute top-10 left-[12%] hidden size-6 text-primary/35 sm:block' />
				</div>

				<div className='relative mx-auto max-w-xl'>
					<span className='mx-auto flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-card ring-1 ring-primary/10'>
						<UnplugIcon aria-hidden='true' className='size-6' />
					</span>
					<p className='mt-5 inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/10'>
						<BlocksIcon aria-hidden='true' className='size-3.5' />
						Модуль не подключён
					</p>
					<h1 className='mt-4 font-heading text-2xl leading-tight font-extrabold tracking-[-0.03em] text-foreground sm:text-3xl'>
						Модуль{' '}
						<span className='relative inline-block'>
							«Запись»
							<Underline className='-bottom-1.5 left-0 h-2.5 w-full' />
						</span>{' '}
						отключён
					</h1>
					<p className='mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base'>
						Вкладка «Записи» скрыта из меню, но данные не потеряны:
						сохранено записей —{' '}
						<span className='font-semibold text-foreground'>
							{bookings.length}
						</span>
						. Подключите модуль, чтобы снова открыть журнал записей.
					</p>
					<Link
						href='/dashboard/modules'
						className={`mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-brand transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-lg ${focusRing}`}
					>
						<BlocksIcon aria-hidden='true' className='size-4' />
						Перейти к модулям
					</Link>
				</div>
			</section>
		)
	}

	const confirmedCount = bookings.filter(
		booking => booking.status === 'confirmed',
	).length
	const pendingCount = bookings.filter(
		booking => booking.status === 'created',
	).length

	function handleAddTestBooking() {
		const created = addTestBooking()
		if (!created) {
			return
		}
		toast.add({
			title: 'Тестовая запись добавлена',
			description: `${created.clientName} · ${created.service} · ${created.time}`,
			type: 'success',
		})
	}

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
				<div>
					<div className='flex flex-wrap items-center gap-2.5'>
						<h1 className='font-heading text-2xl font-semibold tracking-tight sm:text-3xl'>
							Записи
						</h1>
						<Badge
							variant='outline'
							className='border-primary/20 bg-accent text-accent-foreground'
						>
							Тестовые данные
						</Badge>
					</div>
					<p className='mt-1.5 text-sm text-muted-foreground'>
						Онлайн-запись, расписание мастеров и статусы визитов.
						Данные сохраняются независимо от состояния модуля.
					</p>
				</div>
				<button
					type='button'
					onClick={handleAddTestBooking}
					className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-brand transition-colors hover:bg-primary-hover ${focusRing}`}
				>
					<PlusIcon aria-hidden='true' className='size-4' />
					Добавить тестовую запись
				</button>
			</div>

			<div className='grid gap-4 sm:grid-cols-3'>
				<Card className='bg-card/80 shadow-xs'>
					<CardHeader className='gap-2'>
						<CardDescription className='flex items-center gap-2 text-xs font-medium'>
							<DatabaseIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Всего записей
						</CardDescription>
						<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
							{bookings.length}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card className='bg-card/80 shadow-xs'>
					<CardHeader className='gap-2'>
						<CardDescription className='flex items-center gap-2 text-xs font-medium'>
							<CheckCircle2Icon
								aria-hidden='true'
								className='size-4 text-success'
							/>
							Подтверждено
						</CardDescription>
						<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
							{confirmedCount}
						</CardTitle>
					</CardHeader>
				</Card>
				<Card className='bg-card/80 shadow-xs'>
					<CardHeader className='gap-2'>
						<CardDescription className='flex items-center gap-2 text-xs font-medium'>
							<Clock3Icon
								aria-hidden='true'
								className='size-4 text-info'
							/>
							Ожидают подтверждения
						</CardDescription>
						<CardTitle className='font-heading text-2xl font-bold tracking-tight'>
							{pendingCount}
						</CardTitle>
					</CardHeader>
				</Card>
			</div>

			<Card className='overflow-hidden bg-card/90 shadow-card'>
				<CardHeader className='border-b border-border/70'>
					<div className='flex flex-wrap items-center justify-between gap-3'>
						<div>
							<CardTitle className='font-heading text-base font-semibold'>
								Журнал записей
							</CardTitle>
							<CardDescription className='mt-1'>
								Тестовые данные хранятся локально в браузере и
								не удаляются при отключении модуля.
							</CardDescription>
						</div>
						<span className='inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground'>
							<CalendarDaysIcon
								aria-hidden='true'
								className='size-3.5'
							/>
							{bookings.length} записей
						</span>
					</div>
				</CardHeader>
				<CardContent className='px-0'>
					<div className='overflow-x-auto'>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className='pl-4 sm:pl-6'>
										Дата и время
									</TableHead>
									<TableHead>Клиент</TableHead>
									<TableHead>Услуга</TableHead>
									<TableHead>Мастер</TableHead>
									<TableHead className='pr-4 sm:pr-6'>
										Статус
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{bookings.map(booking => {
									const status = statusMeta[booking.status]
									return (
										<TableRow key={booking.id}>
											<TableCell className='pl-4 sm:pl-6'>
												<div className='font-medium text-foreground'>
													{formatBookingDate(booking.date)}
												</div>
												<div className='text-xs text-muted-foreground'>
													{booking.time}
												</div>
											</TableCell>
											<TableCell>
												<div className='font-medium text-foreground'>
													{booking.clientName}
												</div>
												<div className='text-xs text-muted-foreground'>
													{booking.phone}
												</div>
											</TableCell>
											<TableCell>{booking.service}</TableCell>
											<TableCell>{booking.master}</TableCell>
											<TableCell className='pr-4 sm:pr-6'>
												<Badge
													variant='outline'
													className={cn(
														status.className,
													)}
												>
													{status.label}
												</Badge>
											</TableCell>
										</TableRow>
									)
								})}
							</TableBody>
						</Table>
					</div>
				</CardContent>
			</Card>
		</section>
	)
}
