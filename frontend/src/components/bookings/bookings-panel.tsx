'use client'

import {
	BlocksIcon,
	CalendarClockIcon,
	CalendarDaysIcon,
	SparklesIcon,
	UnplugIcon,
} from 'lucide-react'
import Link from 'next/link'

import { BookingsJournal } from '@/components/bookings/bookings-journal'
import { BookingWindowsPanel } from '@/components/bookings/booking-windows-panel'
import { focusRing } from '@/components/landing/shared/focus-ring'
import { Underline } from '@/components/landing/shared/underline'
import { Spinner } from '@/components/ui/spinner'
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from '@/components/ui/tabs'
import { useModules } from '@/lib/modules'
import type { ProfileRole } from '@/lib/profile'
import {
	buildStorageKey,
	usePersistentState,
} from '@/lib/storage/local-storage-store'

type BookingsTab = 'journal' | 'windows'

export function BookingsPanel({
	role,
	canCreateBookings,
	storageScope,
}: {
	role: ProfileRole
	canCreateBookings?: boolean
	storageScope: string
}) {
	const { hydrated: modulesHydrated, isConnected } = useModules()
	const [activeTab, setActiveTab] = usePersistentState<BookingsTab>(
		buildStorageKey('dashboard-bookings', storageScope, 'tab'),
		'journal',
		{
			parse: value =>
				value === 'journal' || value === 'windows' ? value : null,
		},
	)

	if (!modulesHydrated) {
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
						Вкладка «Записи» скрыта из меню, но записи клиентов и окна
						мастеров сохранены на сервере. Подключите модуль, чтобы
						снова открыть журнал записей и календарь окон.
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

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-col gap-1.5'>
				<h1 className='font-heading text-2xl font-semibold tracking-tight'>
					Записи
				</h1>
				<p className='text-sm text-muted-foreground'>
					Журнал записей клиентов и календарь окон записи мастеров.
				</p>
			</div>

			<Tabs
				value={activeTab}
				onValueChange={value => {
					if (value === 'journal' || value === 'windows') {
						setActiveTab(value)
					}
				}}
				className='gap-5'
			>
				<TabsList className='h-10 w-full justify-start rounded-xl bg-muted p-1 sm:w-fit'>
					<TabsTrigger
						value='journal'
						className='h-8 gap-2 rounded-lg px-4'
					>
						<CalendarDaysIcon aria-hidden='true' className='size-4' />
						Журнал записей
					</TabsTrigger>
					<TabsTrigger
						value='windows'
						className='h-8 gap-2 rounded-lg px-4'
					>
						<CalendarClockIcon
							aria-hidden='true'
							className='size-4'
						/>
						Окна записи
					</TabsTrigger>
				</TabsList>
				<TabsContent value='journal'>
					<BookingsJournal role={role} canCreateBookings={canCreateBookings} storageScope={storageScope} />
				</TabsContent>
				<TabsContent value='windows'>
					<BookingWindowsPanel
						role={role}
						storageScope={storageScope}
					/>
				</TabsContent>
			</Tabs>
		</section>
	)
}
