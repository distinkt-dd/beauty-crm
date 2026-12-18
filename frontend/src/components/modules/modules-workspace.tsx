'use client'

import {
	ArrowRightIcon,
	BlocksIcon,
	CheckIcon,
	GripVerticalIcon,
	HourglassIcon,
	LockKeyholeIcon,
	MousePointer2Icon,
	PlugIcon,
	ShieldCheckIcon,
	SparklesIcon,
	UnplugIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type DragEvent } from 'react'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Underline } from '@/components/landing/shared/underline'
import { Badge } from '@/components/ui/badge'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { useBookings } from '@/lib/bookings'
import {
	getModuleHref,
	getModuleIcon,
	getModulesErrorMessage,
	isModuleId,
	useModules,
	type ModuleConnection,
	type ModuleId,
	type ModuleTreeParent,
} from '@/lib/modules'
import { cn } from '@/lib/utils'

const DRAG_MIME = 'application/x-beauty-module'

type DragTarget = 'core' | 'canvas' | ModuleId

export function ModulesWorkspace() {
	const {
		catalog,
		connections,
		hydrated,
		error,
		getModule,
		isConnected,
		connectModule,
		disconnectModule,
	} = useModules()
	const { bookings, hydrated: bookingsHydrated } = useBookings()
	const [draggedModuleId, setDraggedModuleId] = useState<ModuleId | null>(
		null,
	)
	const [dragOverTarget, setDragOverTarget] = useState<DragTarget | null>(
		null,
	)
	const [confirmModuleId, setConfirmModuleId] = useState<ModuleId | null>(
		null,
	)

	const connectionsByParent = useMemo(() => {
		const map = new Map<ModuleTreeParent, ModuleConnection[]>()
		for (const connection of connections) {
			const siblings = map.get(connection.parentId) ?? []
			siblings.push(connection)
			map.set(connection.parentId, siblings)
		}
		return map
	}, [connections])

	if (!hydrated || !bookingsHydrated) {
		return (
			<div className='flex flex-1 items-center justify-center py-20'>
				<Spinner className='size-5 text-muted-foreground' />
			</div>
		)
	}

	const connectedCount = connections.length
	const progress =
		catalog.length > 0
			? Math.round((connectedCount / catalog.length) * 100)
			: 0

	function getDraggedModule(event: DragEvent<HTMLElement>): ModuleId | null {
		const raw =
			event.dataTransfer.getData(DRAG_MIME) ||
			event.dataTransfer.getData('text/plain') ||
			draggedModuleId
		return isModuleId(raw) ? raw : null
	}

	function handleDragStart(event: DragEvent<HTMLElement>, moduleId: ModuleId) {
		setDraggedModuleId(moduleId)
		event.dataTransfer.effectAllowed = 'copy'
		event.dataTransfer.setData(DRAG_MIME, moduleId)
		event.dataTransfer.setData('text/plain', moduleId)
	}

	function handleDragEnd() {
		setDraggedModuleId(null)
		setDragOverTarget(null)
	}

	function handleDragOverTarget(
		event: DragEvent<HTMLElement>,
		target: DragTarget,
	) {
		if (!draggedModuleId) {
			return
		}
		event.preventDefault()
		event.stopPropagation()
		event.dataTransfer.dropEffect = 'copy'
		setDragOverTarget(current => (current === target ? current : target))
	}

	function handleDragLeaveTarget(
		event: DragEvent<HTMLElement>,
		target: DragTarget,
	) {
		const related = event.relatedTarget as Node | null
		if (related && event.currentTarget.contains(related)) {
			return
		}
		setDragOverTarget(current => (current === target ? null : current))
	}

	async function connect(moduleId: ModuleId, parentId: ModuleTreeParent) {
		const definition = getModule(moduleId)
		if (!definition) {
			return
		}

		if (definition.status === 'IN_DEVELOPMENT') {
			toast.add({
				title: `Модуль «${definition.title}» ещё в разработке`,
				description:
					'Его пока нельзя переносить в дерево и подключать.',
				type: 'warning',
			})
			return
		}

		try {
			await connectModule(moduleId, parentId)
			const parentLabel =
				parentId === 'core'
					? 'ядру платформы'
					: `модулю «${getModule(parentId)?.title ?? parentId}»`
			const description =
				moduleId === 'booking'
					? `Ветка добавлена к ${parentLabel}. Вкладка «Записи» появилась в меню.`
					: `Ветка добавлена к ${parentLabel}. Данные модуля сохраняются.`

			toast.add({
				title: `Модуль «${definition.title}» подключён`,
				description,
				type: 'success',
			})
		} catch (connectError) {
			toast.add({
				title: `Не удалось подключить модуль «${definition.title}»`,
				description: getModulesErrorMessage(connectError),
				type: 'error',
			})
		}
	}

	async function disconnect(moduleId: ModuleId) {
		const definition = getModule(moduleId)
		if (!definition) {
			return
		}

		try {
			await disconnectModule(moduleId)
			const description =
				moduleId === 'booking'
					? `Вкладка «Записи» скрыта из меню. Сохранено записей: ${bookings.length} — данные не удалены.`
					: 'Ветка удалена из дерева. Данные модуля сохранены.'

			toast.add({
				title: `Модуль «${definition.title}» отключён`,
				description,
				type: 'info',
			})
		} catch (disconnectError) {
			toast.add({
				title: `Не удалось отключить модуль «${definition.title}»`,
				description: getModulesErrorMessage(disconnectError),
				type: 'error',
			})
		}
	}

	function handleDropOnTarget(
		event: DragEvent<HTMLElement>,
		parentId: ModuleTreeParent,
	) {
		event.preventDefault()
		event.stopPropagation()
		const moduleId = getDraggedModule(event)
		setDraggedModuleId(null)
		setDragOverTarget(null)
		if (!moduleId || isConnected(moduleId)) {
			return
		}
		void connect(moduleId, parentId)
	}

	const rootChildren = connectionsByParent.get('core') ?? []
	const isDragging = draggedModuleId !== null
	const confirmModule = confirmModuleId ? getModule(confirmModuleId) : null

	function renderBranch(connection: ModuleConnection) {
		const definition = getModule(connection.moduleId)
		if (!definition) {
			return null
		}
		const ModuleIcon = getModuleIcon(connection.moduleId)
		const href = getModuleHref(connection.moduleId)
		const children = connectionsByParent.get(connection.moduleId) ?? []
		const isOver = dragOverTarget === connection.moduleId

		return (
			<div key={connection.moduleId} className='relative'>
				<span
					aria-hidden='true'
					className='absolute top-7 -left-5 h-px w-5 bg-primary/25 sm:-left-6 sm:w-6'
				/>
				<div
					data-module-node={connection.moduleId}
					onDragOver={event =>
						handleDragOverTarget(event, connection.moduleId)
					}
					onDragLeave={event =>
						handleDragLeaveTarget(event, connection.moduleId)
					}
					onDrop={event => handleDropOnTarget(event, connection.moduleId)}
					className={cn(
						'relative rounded-2xl border bg-card p-3.5 shadow-xs transition-all sm:p-4',
						isOver
							? 'border-primary bg-accent/60 shadow-md ring-2 ring-primary/20'
							: 'border-border/80',
						isDragging && !isOver && 'border-primary/30',
					)}
				>
					{isOver && (
						<span className='pointer-events-none absolute -top-2.5 right-3 rounded-full bg-primary px-2.5 py-0.5 text-[0.625rem] font-semibold text-primary-foreground shadow-brand'>
							Отпустите здесь
						</span>
					)}
					<div className='flex flex-wrap items-start gap-3'>
						<span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
							<ModuleIcon
								aria-hidden='true'
								className='size-4.5'
							/>
						</span>
						<div className='min-w-0 flex-1'>
							<div className='flex flex-wrap items-center gap-2'>
								<p className='font-heading text-sm font-semibold tracking-tight text-foreground'>
									{definition.title}
								</p>
								<span className='rounded-full bg-accent px-2 py-0.5 text-[0.6875rem] font-medium text-accent-foreground'>
									{definition.category}
								</span>
							</div>
							<p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
								{definition.description}
							</p>
						</div>
						<div className='flex shrink-0 items-center gap-1.5 self-start'>
							{href && (
								<Link
									href={href}
									className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/20 bg-accent px-3 text-[0.6875rem] font-semibold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground ${focusRing}`}
								>
									Открыть
									<ArrowRightIcon
										aria-hidden='true'
										className='size-3'
									/>
								</Link>
							)}
							<button
								type='button'
								onClick={() => {
									setConfirmModuleId(connection.moduleId)
								}}
								aria-label={`Отключить модуль «${definition.title}»`}
								title='Отключить модуль'
								className={`inline-flex size-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive ${focusRing}`}
							>
								<UnplugIcon aria-hidden='true' className='size-4' />
							</button>
						</div>
					</div>
					{children.length > 0 && (
						<div className='mt-3 border-l border-primary/20 pl-5 sm:pl-6'>
							<div className='space-y-3'>
								{children.map(renderBranch)}
							</div>
						</div>
					)}
				</div>
			</div>
		)
	}

	return (
		<section className='flex flex-col gap-6'>
			<div className='relative isolate overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-r from-accent/60 via-surface-warm/80 to-accent/40 p-6 shadow-sm sm:p-8'>
				<div
					aria-hidden='true'
					className='pointer-events-none absolute inset-0 -z-10'
				>
					<div className='absolute -top-24 -left-20 size-64 rounded-full bg-primary/15 blur-3xl' />
					<div className='absolute -right-20 -bottom-24 size-72 rounded-full bg-primary/10 blur-3xl' />
					<div className='landing-dot-grid landing-dot-grid-fade absolute -top-6 -right-10 size-56 opacity-60' />
					<SparklesIcon className='landing-float absolute top-10 left-[12%] hidden size-6 text-primary/35 sm:block' />
				</div>

				<div className='relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between'>
					<div className='max-w-3xl'>
						<p className='inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/10'>
							<BlocksIcon aria-hidden='true' className='size-3.5' />
							Модульная платформа
						</p>
						<h1 className='mt-4 font-heading text-3xl leading-tight font-extrabold tracking-[-0.03em] text-foreground sm:text-4xl'>
							Модули{' '}
							<span className='relative inline-block'>
								салона
								<Underline className='-bottom-2 left-0 h-3 w-full' />
							</span>
						</h1>
						<p className='mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base'>
							Подключайте возможности по мере роста салона:
							перетаскивайте карточки модулей в дерево или подключайте
							их в один клик. Вкладки разделов появляются в меню
							автоматически.
						</p>
					</div>

					<div className='flex w-full flex-col gap-2 rounded-2xl border border-primary/15 bg-card/80 px-4 py-3 shadow-xs backdrop-blur-sm lg:w-64'>
						<div className='flex items-center justify-between gap-6'>
							<span className='text-xs font-medium text-muted-foreground'>
								Подключено модулей
							</span>
							<span className='font-heading text-sm font-bold text-foreground'>
								{connectedCount} из {catalog.length}
							</span>
						</div>
						<div className='h-1.5 overflow-hidden rounded-full bg-muted'>
							<div
								className='h-full rounded-full bg-gradient-to-r from-primary via-primary to-primary/70 transition-all duration-500'
								style={{ width: `${progress}%` }}
							/>
						</div>
					</div>
				</div>
			</div>

			{error && (
				<div
					role='alert'
					className='rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive'
				>
					Не удалось загрузить данные модулей: {error}
				</div>
			)}

			<div className='grid items-start gap-6 xl:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]'>
				<aside className='flex min-w-0 flex-col gap-3'>
					<div className='flex items-end justify-between gap-3 px-1'>
						<div>
							<h2 className='font-heading text-lg font-semibold tracking-tight'>
								Каталог модулей
							</h2>
							<p className='mt-0.5 text-xs text-muted-foreground'>
								Перетащите карточку в дерево справа или нажмите
								«Подключить».
							</p>
						</div>
						<span className='shrink-0 rounded-full bg-card px-2.5 py-1 text-[0.6875rem] font-semibold text-muted-foreground ring-1 ring-border'>
							{catalog.length} модулей
						</span>
					</div>

					<div className='flex flex-col gap-3'>
						{catalog.map(definition => {
							const connected = isConnected(definition.id)
							const isDragged = draggedModuleId === definition.id
							const inDevelopment =
								definition.status === 'IN_DEVELOPMENT'
							const ModuleIcon = getModuleIcon(definition.id)

							return (
								<article
									key={definition.id}
									data-module-card={definition.id}
									data-module-status={definition.status}
									draggable={!connected && !inDevelopment}
									onDragStart={event => {
										if (!connected && !inDevelopment) {
											handleDragStart(event, definition.id)
										}
									}}
									onDragEnd={handleDragEnd}
									className={cn(
										'group relative rounded-2xl border bg-card p-4 shadow-xs transition-all duration-200',
										connected
											? 'border-primary/20 bg-surface-warm/70'
											: inDevelopment
												? 'border-border/70 bg-muted/30'
												: 'cursor-grab border-border/80 hover:border-primary/40 hover:shadow-card active:cursor-grabbing',
										isDragged && 'opacity-50',
									)}
								>
									<div className='flex items-start gap-3'>
										<span
											className={cn(
												'flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors',
												connected
													? 'bg-primary text-primary-foreground shadow-brand'
													: inDevelopment
														? 'bg-muted text-muted-foreground'
														: 'bg-accent text-accent-foreground',
											)}
										>
											<ModuleIcon
												aria-hidden='true'
												className='size-4.5'
											/>
										</span>
										<div className='min-w-0 flex-1'>
											<div className='flex flex-wrap items-center gap-2'>
												<h3 className='font-heading text-sm font-semibold tracking-tight text-foreground'>
													{definition.title}
												</h3>
												<Badge
													variant='outline'
													className='border-transparent bg-muted/70 text-[0.6875rem] text-muted-foreground'
												>
													{definition.category}
												</Badge>
												{inDevelopment && (
													<Badge
														variant='outline'
														className='border-transparent bg-warning-soft text-[0.6875rem] text-warning-foreground'
													>
														В разработке
													</Badge>
												)}
											</div>
											<p className='mt-1.5 text-xs leading-relaxed text-muted-foreground'>
												{definition.description}
											</p>
										</div>
										{!connected && !inDevelopment && (
											<span
												aria-hidden='true'
												className='mt-0.5 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary'
											>
												<GripVerticalIcon className='size-4' />
											</span>
										)}
										{!connected && inDevelopment && (
											<span
												aria-hidden='true'
												className='mt-0.5 shrink-0 text-muted-foreground/60'
											>
												<HourglassIcon className='size-4' />
											</span>
										)}
									</div>

									<div className='mt-3 flex flex-wrap gap-1.5'>
										{definition.features.map(feature => (
											<span
												key={feature}
												className='rounded-full bg-muted/70 px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground'
											>
												{feature}
											</span>
										))}
									</div>

									{definition.id === 'booking' && (
										<p className='mt-3 rounded-xl bg-card/80 px-3 py-2 text-[0.6875rem] leading-relaxed text-muted-foreground ring-1 ring-border/70'>
											{connected
												? `Вкладка «Записи» добавлена в меню. Сохранено записей: ${bookings.length}.`
												: inDevelopment
													? `Модуль «Запись» ещё в разработке. Вкладка «Записи» скрыта, сохранено записей: ${bookings.length}.`
													: `Вкладка «Записи» скрыта, но данные сохранены: ${bookings.length} записей.`}
										</p>
									)}

									<div className='mt-4 flex flex-wrap items-center justify-between gap-2'>
										{connected ? (
											<>
												<span className='inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold text-success'>
													<CheckIcon
														aria-hidden='true'
														className='size-3.5'
														strokeWidth={3}
													/>
													Подключён
												</span>
												<button
													type='button'
													onClick={() => {
														setConfirmModuleId(
															definition.id,
														)
													}}
													className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive ${focusRing}`}
												>
													<UnplugIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													Отключить
												</button>
											</>
										) : inDevelopment ? (
											<>
												<span className='inline-flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground'>
													<HourglassIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													Перенос и подключение недоступны
												</span>
												<button
													type='button'
													disabled
													title='Модуль ещё в разработке'
													className='inline-flex h-8 cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-border bg-muted/60 px-3.5 text-xs font-semibold text-muted-foreground'
												>
													<LockKeyholeIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													В разработке
												</button>
											</>
										) : (
											<>
												<span className='inline-flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground'>
													<GripVerticalIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													или перетащите в дерево
												</span>
												<button
													type='button'
													onClick={() => {
														void connect(
															definition.id,
															'core',
														)
													}}
													className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-brand transition-colors hover:bg-primary-hover ${focusRing}`}
												>
													<PlugIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													Подключить
												</button>
											</>
										)}
									</div>
								</article>
							)
						})}
					</div>
				</aside>

				<div className='flex min-w-0 flex-col gap-3 xl:sticky xl:top-24'>
					<div className='flex flex-wrap items-end justify-between gap-3 px-1'>
						<div>
							<h2 className='font-heading text-lg font-semibold tracking-tight'>
								Дерево модулей
							</h2>
							<p className='mt-0.5 text-xs text-muted-foreground'>
								{isDragging
									? 'Отпустите модуль на нужном узле или на ядре, чтобы подключить его.'
									: 'Перетаскивайте модули на ядро или на другой модуль, чтобы строить ветки.'}
							</p>
						</div>
						<span className='inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[0.6875rem] font-semibold text-accent-foreground'>
							<MousePointer2Icon
								aria-hidden='true'
								className='size-3.5'
							/>
							Drag & drop
						</span>
					</div>

					<div
						onDragOver={event => handleDragOverTarget(event, 'canvas')}
						onDragLeave={event =>
							handleDragLeaveTarget(event, 'canvas')
						}
						onDrop={event => handleDropOnTarget(event, 'core')}
						className={cn(
							'landing-dot-grid relative isolate min-h-[30rem] overflow-hidden rounded-[1.75rem] border border-dashed p-5 transition-colors sm:p-7',
							dragOverTarget === 'canvas'
								? 'border-primary bg-accent/40'
								: isDragging
									? 'border-primary/60 bg-surface-warm/80'
									: 'border-primary/20 bg-surface-warm/60',
						)}
					>
						<div
							aria-hidden='true'
							className='pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-card/70 via-transparent to-accent/30'
						/>

						<div
							data-module-node='core'
							onDragOver={event => handleDragOverTarget(event, 'core')}
							onDragLeave={event =>
								handleDragLeaveTarget(event, 'core')
							}
							onDrop={event => handleDropOnTarget(event, 'core')}
							className={cn(
								'relative inline-flex max-w-full flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 shadow-card transition-all',
								dragOverTarget === 'core'
									? 'border-primary bg-accent text-accent-foreground ring-2 ring-primary/25'
									: isDragging
										? 'border-primary/40 bg-card/95'
										: 'border-primary/20 bg-card/90',
							)}
						>
							<span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-brand'>
								<SparklesIcon
									aria-hidden='true'
									className='size-4.5'
								/>
							</span>
							<div className='min-w-0'>
								<p className='font-heading text-sm font-semibold tracking-tight text-foreground'>
									beauty-crm
								</p>
								<p className='text-[0.6875rem] text-muted-foreground'>
									Ядро платформы
								</p>
							</div>
							<span className='rounded-full bg-accent px-2.5 py-1 text-[0.6875rem] font-semibold text-accent-foreground'>
								База
							</span>
							{dragOverTarget === 'core' && (
								<span className='pointer-events-none absolute -top-2.5 right-3 rounded-full bg-primary px-2.5 py-0.5 text-[0.625rem] font-semibold text-primary-foreground shadow-brand'>
									Отпустите здесь
								</span>
							)}
						</div>

						{rootChildren.length === 0 ? (
							<div
								className={cn(
									'mt-6 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-12 text-center transition-colors',
									isDragging
										? 'border-primary bg-accent/50'
										: 'border-primary/25 bg-card/50',
								)}
							>
								<span className='flex size-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground'>
									<MousePointer2Icon
										aria-hidden='true'
										className='size-5'
									/>
								</span>
								<p className='font-heading text-sm font-semibold text-foreground'>
									{isDragging
										? 'Отпустите модуль, чтобы подключить его'
										: 'Дерево пока пустое'}
								</p>
								<p className='max-w-sm text-xs leading-relaxed text-muted-foreground'>
									Перетащите сюда карточку модуля из каталога —
									она станет веткой от ядра платформы. Модули в
									разработке пока недоступны для подключения.
								</p>
							</div>
						) : (
							<div className='mt-3 ml-5 border-l border-primary/20 pl-5 sm:ml-6 sm:pl-6'>
								<div className='space-y-3'>
									{rootChildren.map(renderBranch)}
								</div>
							</div>
						)}
					</div>

					<div className='flex items-start gap-3 rounded-2xl border border-primary/15 bg-card/70 p-4 text-xs leading-relaxed text-muted-foreground'>
						<ShieldCheckIcon
							aria-hidden='true'
							className='mt-0.5 size-4 shrink-0 text-primary'
						/>
						<p>
							<span className='font-medium text-foreground'>
								Данные сохраняются всегда.
							</span>{' '}
							Подключения модулей сохраняются на сервере. Отключение
							модуля скрывает его ветку и вкладку в меню, но не удаляет
							накопленные записи: они по-прежнему хранятся локально в
							браузере.
						</p>
					</div>
				</div>
			</div>

			{confirmModule && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setConfirmModuleId(null)
						}
					}}
					title={`Отключить модуль «${confirmModule.title}»?`}
					description={
						confirmModule.id === 'booking'
							? `Вкладка «Записи» будет скрыта из меню. Сохранённые записи (${bookings.length}) останутся в браузере.`
							: 'Ветка модуля будет удалена из дерева. Накопленные данные модуля сохранятся.'
					}
					confirmLabel='Отключить модуль'
					pendingLabel='Отключаем...'
					onConfirm={async () => {
						await disconnect(confirmModule.id)
					}}
				/>
			)}
		</section>
	)
}
