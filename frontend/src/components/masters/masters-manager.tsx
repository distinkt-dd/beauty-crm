'use client'

import {
	CheckIcon,
	CopyIcon,
	MailPlusIcon,
	PencilIcon,
	ScissorsIcon,
	SearchIcon,
	Trash2Icon,
	UserPlusIcon,
	XIcon,
} from 'lucide-react'
import {
	useEffect,
	useMemo,
	useState,
	useSyncExternalStore,
	type FormEvent,
} from 'react'

import { MasterEditDialog } from '@/components/masters/master-edit-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
	Field,
	FieldError,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import {
	getSalonsErrorMessage,
	inviteMasterSchema,
	salonsApi,
	type SalonInvitation,
	type SalonJoinRequest,
	type SalonMaster,
} from '@/lib/salons'

type ConfirmTarget =
	| { kind: 'remove-master'; master: SalonMaster }
	| { kind: 'reject-request'; request: SalonJoinRequest }
	| { kind: 'cancel-invitation'; invitation: SalonInvitation }

type MasterSort = 'newest' | 'oldest' | 'name'

const MASTER_SORT_ITEMS: ReadonlyArray<{ value: MasterSort; label: string }> = [
	{ value: 'newest', label: 'Сначала новые' },
	{ value: 'oldest', label: 'Сначала старые' },
	{ value: 'name', label: 'По имени' },
]

function formatJoinedDate(value: string): string {
	return new Date(value).toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
}

export function MastersManager() {
	const [masters, setMasters] = useState<SalonMaster[]>([])
	const [requests, setRequests] = useState<SalonJoinRequest[]>([])
	const [invitations, setInvitations] = useState<SalonInvitation[]>([])
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [email, setEmail] = useState('')
	const [emailError, setEmailError] = useState<string | undefined>()
	const [pendingAction, setPendingAction] = useState<string | null>(null)
	const [editingMaster, setEditingMaster] = useState<SalonMaster | null>(null)
	const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(
		null,
	)
	const [searchQuery, setSearchQuery] = useState('')
	const [sortBy, setSortBy] = useState<MasterSort>('newest')
	const origin = useSyncExternalStore(
		() => () => {},
		() => window.location.origin,
		() => '',
	)

	function getInviteLink(token: string): string {
		return origin
			? `${origin}/invite/${encodeURIComponent(token)}`
			: ''
	}

	async function handleCopyInviteLink(invitation: SalonInvitation) {
		const link = getInviteLink(invitation.token)
		if (!link) {
			return
		}
		try {
			await navigator.clipboard.writeText(link)
			toast.add({
				title: 'Ссылка скопирована',
				description: `Отправьте её мастеру ${invitation.email}.`,
				type: 'success',
			})
		} catch {
			const input = document.getElementById(
				`invite-link-${invitation.id}`,
			) as HTMLInputElement | null
			input?.focus()
			input?.select()
			toast.add({
				title: 'Ссылка выделена',
				description: 'Скопируйте её вручную.',
				type: 'info',
			})
		}
	}

	const visibleMasters = useMemo(() => {
		const query = searchQuery.trim().toLowerCase()
		const filtered = query
			? masters.filter(master => {
					const haystack = [
						master.user.name ?? '',
						master.user.email,
						master.user.phone,
					]
						.join(' ')
						.toLowerCase()
					return haystack.includes(query)
				})
			: masters

		return [...filtered].sort((a, b) => {
			if (sortBy === 'name') {
				return (a.user.name ?? a.user.email).localeCompare(
					b.user.name ?? b.user.email,
					'ru',
					{ sensitivity: 'base' },
				)
			}

			const timeA = Date.parse(a.createdAt)
			const timeB = Date.parse(b.createdAt)
			return sortBy === 'newest' ? timeB - timeA : timeA - timeB
		})
	}, [masters, searchQuery, sortBy])

	useEffect(() => {
		let cancelled = false

		async function loadTeam() {
			try {
				const [loadedMasters, loadedRequests, loadedInvitations] =
					await Promise.all([
						salonsApi.getMasters(),
						salonsApi.getJoinRequests(),
						salonsApi.getInvitations(),
					])
				if (cancelled) {
					return
				}
				setMasters(loadedMasters)
				setRequests(loadedRequests)
				setInvitations(loadedInvitations)
				setErrorMessage(null)
			} catch (error) {
				if (!cancelled) {
					setErrorMessage(getSalonsErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		void loadTeam()

		return () => {
			cancelled = true
		}
	}, [])

	async function reloadTeam() {
		const [loadedMasters, loadedRequests, loadedInvitations] =
			await Promise.all([
				salonsApi.getMasters(),
				salonsApi.getJoinRequests(),
				salonsApi.getInvitations(),
			])
		setMasters(loadedMasters)
		setRequests(loadedRequests)
		setInvitations(loadedInvitations)
		setErrorMessage(null)
	}

	async function handleInvite(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (pendingAction) {
			return
		}

		const parsed = inviteMasterSchema.safeParse({ email })
		if (!parsed.success) {
			setEmailError(parsed.error.issues[0]?.message)
			return
		}

		setEmailError(undefined)
		setErrorMessage(null)
		setPendingAction('invite')
		try {
			await salonsApi.inviteMaster(parsed.data)
			setEmail('')
			toast.add({
				title: 'Приглашение создано',
				description: `Ссылка для ${parsed.data.email} появилась в списке ниже — отправьте её мастеру.`,
				type: 'success',
			})
			await reloadTeam()
		} catch (error) {
			setErrorMessage(getSalonsErrorMessage(error))
		} finally {
			setPendingAction(null)
		}
	}

	async function handleRequestAction(
		requestId: string,
		action: 'approve' | 'reject',
	) {
		if (pendingAction) {
			return
		}

		setErrorMessage(null)
		setPendingAction(`${action}:${requestId}`)
		try {
			if (action === 'approve') {
				await salonsApi.approveJoinRequest(requestId)
				toast.add({
					title: 'Запрос подтверждён',
					description: 'Мастер добавлен в салон.',
					type: 'success',
				})
			} else {
				await salonsApi.rejectJoinRequest(requestId)
				toast.add({
					title: 'Запрос отклонён',
					type: 'info',
				})
			}
			await reloadTeam()
		} catch (error) {
			setErrorMessage(getSalonsErrorMessage(error))
		} finally {
			setPendingAction(null)
		}
	}

	async function handleConfirmAction(target: ConfirmTarget) {
		setErrorMessage(null)
		try {
			if (target.kind === 'remove-master') {
				await salonsApi.deleteMaster(target.master.id)
				toast.add({
					title: 'Мастер удалён',
					description: `${target.master.user.name ?? target.master.user.email} больше не состоит в салоне.`,
					type: 'info',
				})
			} else if (target.kind === 'reject-request') {
				await salonsApi.rejectJoinRequest(target.request.id)
				toast.add({
					title: 'Запрос отклонён',
					type: 'info',
				})
			} else {
				await salonsApi.deleteInvitation(target.invitation.id)
				toast.add({
					title: 'Приглашение отменено',
					description: `Приглашение для ${target.invitation.email} удалено.`,
					type: 'info',
				})
			}
			await reloadTeam()
		} catch (error) {
			const message = getSalonsErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось выполнить действие',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

	const confirmDialog = (() => {
		if (!confirmTarget) {
			return null
		}

		if (confirmTarget.kind === 'remove-master') {
			const masterName =
				confirmTarget.master.user.name ?? confirmTarget.master.user.email
			return {
				title: 'Удалить мастера из салона?',
				description: `${masterName} потеряет доступ к салону. Его данные профиля сохранятся, но мастер не сможет работать в салоне, пока его снова не пригласят.`,
				confirmLabel: 'Удалить мастера',
				pendingLabel: 'Удаляем...',
			}
		}

		if (confirmTarget.kind === 'reject-request') {
			const requestName =
				confirmTarget.request.user.name ??
				confirmTarget.request.user.email
			return {
				title: 'Отклонить запрос на вступление?',
				description: `Запрос от ${requestName} будет отклонён. Мастер сможет отправить новый запрос позже.`,
				confirmLabel: 'Отклонить запрос',
				pendingLabel: 'Отклоняем...',
			}
		}

		return {
			title: 'Отменить приглашение?',
			description: `Приглашение для ${confirmTarget.invitation.email} будет удалено. Мастер не сможет принять его из кабинета.`,
			confirmLabel: 'Отменить приглашение',
			pendingLabel: 'Отменяем...',
		}
	})()

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-col gap-1.5'>
				<h1 className='font-heading text-2xl font-semibold tracking-tight'>
					Мастеры
				</h1>
				<p className='text-sm text-muted-foreground'>
					Управляйте мастерами салона, приглашениями и запросами на
					вступление.
				</p>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className='flex items-center gap-2'>
						<MailPlusIcon
							aria-hidden='true'
							className='size-4 text-primary'
						/>
						Пригласить мастера
					</CardTitle>
					<CardDescription>
						Укажите email мастера и отправьте ему ссылку-приглашение:
						после входа или регистрации он сразу вступит в салон.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleInvite} className='flex flex-col gap-3'>
						<Field data-invalid={Boolean(emailError)}>
							<FieldLabel htmlFor='invite-master-email'>
								Email мастера
							</FieldLabel>
							<div className='flex flex-col gap-2 sm:flex-row'>
								<Input
									id='invite-master-email'
									name='email'
									type='email'
									autoComplete='off'
									placeholder='master@example.com'
									className='h-10 flex-1 rounded-lg px-3.5 text-sm'
									value={email}
									onChange={event => {
										setEmail(event.target.value)
										setEmailError(undefined)
									}}
									aria-invalid={Boolean(emailError) || undefined}
								/>
								<Button
									type='submit'
									disabled={Boolean(pendingAction)}
									className='h-10 shrink-0 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
								>
									<MailPlusIcon
										aria-hidden='true'
										className='size-4'
									/>
									{pendingAction === 'invite'
										? 'Отправляем...'
										: 'Пригласить'}
								</Button>
							</div>
							<FieldError>{emailError}</FieldError>
						</Field>
					</form>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<div className='flex flex-wrap items-start justify-between gap-3'>
						<div className='flex flex-col gap-1.5'>
							<CardTitle className='flex items-center gap-2'>
								<ScissorsIcon
									aria-hidden='true'
									className='size-4 text-primary'
								/>
								Мастера салона
							</CardTitle>
							<CardDescription>
								Редактируйте данные мастеров или удаляйте их из
								салона.
							</CardDescription>
						</div>
						{!loading && (
							<Badge variant='secondary'>{masters.length}</Badge>
						)}
					</div>
				</CardHeader>
				<CardContent className='flex flex-col gap-4'>
					{!loading && masters.length > 0 && (
						<div className='flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between'>
							<div className='relative w-full sm:max-w-sm'>
								<SearchIcon
									aria-hidden='true'
									className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
								/>
								<Input
									id='masters-search'
									name='masters-search'
									type='search'
									autoComplete='off'
									placeholder='Поиск по имени, email или телефону'
									aria-label='Поиск мастеров'
									className='h-10 rounded-lg pr-3 pl-9 text-sm'
									value={searchQuery}
									onChange={event =>
										setSearchQuery(event.target.value)
									}
								/>
							</div>
							<div className='flex items-center gap-2'>
								<span className='text-xs text-muted-foreground'>
									Сортировка:
								</span>
								<Select
									items={MASTER_SORT_ITEMS}
									value={sortBy}
									onValueChange={value => {
										if (value) {
											setSortBy(value as MasterSort)
										}
									}}
								>
									<SelectTrigger
										aria-label='Сортировка мастеров'
										className='h-10 min-w-44 rounded-lg'
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectGroup>
											{MASTER_SORT_ITEMS.map(item => (
												<SelectItem
													key={item.value}
													value={item.value}
												>
													{item.label}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							</div>
						</div>
					)}

					{loading ? (
						<div className='flex items-center justify-center py-6'>
							<Spinner className='size-4 text-muted-foreground' />
						</div>
					) : masters.length === 0 ? (
						<p className='rounded-xl border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
							В салоне пока нет мастеров. Пригласите мастера или
							подтвердите запрос на вступление.
						</p>
					) : visibleMasters.length === 0 ? (
						<div className='flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-3 py-6 text-center'>
							<p className='text-xs text-muted-foreground'>
								Мастера по запросу «{searchQuery.trim()}» не
								найдены.
							</p>
							<Button
								type='button'
								size='sm'
								variant='outline'
								onClick={() => setSearchQuery('')}
								className='rounded-lg'
							>
								Сбросить поиск
							</Button>
						</div>
					) : (
						<div className='flex flex-col gap-2'>
							<p className='text-xs text-muted-foreground'>
								Показано: {visibleMasters.length} из{' '}
								{masters.length}
							</p>
							{visibleMasters.map(master => (
								<div
									key={master.id}
									className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'
								>
									<div className='flex min-w-0 items-center gap-3'>
										<span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
											<ScissorsIcon
												aria-hidden='true'
												className='size-4'
											/>
										</span>
										<div className='min-w-0'>
											<p className='truncate text-sm font-medium'>
												{master.user.name ?? master.user.email}
											</p>
											<p className='truncate text-xs text-muted-foreground'>
												{master.user.email} · {master.user.phone}
											</p>
											<p className='text-xs text-muted-foreground'>
												В салоне с{' '}
												{formatJoinedDate(master.createdAt)}
											</p>
										</div>
									</div>
									<div className='flex items-center gap-1.5'>
										<Button
											type='button'
											size='sm'
											variant='outline'
											disabled={Boolean(pendingAction)}
											onClick={() => setEditingMaster(master)}
											className='rounded-lg'
										>
											<PencilIcon
												aria-hidden='true'
												className='size-3.5'
											/>
											Редактировать
										</Button>
										<Button
											type='button'
											size='sm'
											variant='destructive'
											disabled={Boolean(pendingAction)}
											onClick={() =>
												setConfirmTarget({
													kind: 'remove-master',
													master,
												})
											}
											className='rounded-lg'
										>
											<Trash2Icon
												aria-hidden='true'
												className='size-3.5'
											/>
											Удалить
										</Button>
									</div>
								</div>
							))}
						</div>
					)}
				</CardContent>
			</Card>

			<div className='grid gap-6 lg:grid-cols-2'>
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<UserPlusIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Запросы на вступление
						</CardTitle>
						<CardDescription>
							Подтвердите или отклоните запросы мастеров.
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-2.5'>
						<div className='flex items-center justify-between gap-2'>
							<h3 className='font-heading text-sm font-semibold'>
								Ожидают решения
							</h3>
							<Badge variant='secondary'>{requests.length}</Badge>
						</div>
						{loading ? (
							<div className='flex items-center justify-center py-4'>
								<Spinner className='size-4 text-muted-foreground' />
							</div>
						) : requests.length === 0 ? (
							<p className='rounded-xl border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
								Новых запросов пока нет.
							</p>
						) : (
							<div className='flex flex-col gap-2'>
								{requests.map(request => (
									<div
										key={request.id}
										className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'
									>
										<div className='min-w-0'>
											<p className='truncate text-sm font-medium'>
												{request.user.name ??
													request.user.email}
											</p>
											<p className='truncate text-xs text-muted-foreground'>
												{request.user.email} ·{' '}
												{request.user.phone}
											</p>
										</div>
										<div className='flex items-center gap-1.5'>
											<Button
												type='button'
												size='sm'
												disabled={Boolean(pendingAction)}
												onClick={() => {
													void handleRequestAction(
														request.id,
														'approve',
													)
												}}
												className='rounded-lg'
											>
												<CheckIcon
													aria-hidden='true'
													className='size-3.5'
												/>
												Принять
											</Button>
											<Button
												type='button'
												size='sm'
												variant='outline'
												disabled={Boolean(pendingAction)}
												onClick={() =>
													setConfirmTarget({
														kind: 'reject-request',
														request,
													})
												}
												className='rounded-lg'
											>
												<XIcon
													aria-hidden='true'
													className='size-3.5'
												/>
												Отклонить
											</Button>
										</div>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<MailPlusIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Отправленные приглашения
						</CardTitle>
						<CardDescription>
							Скопируйте ссылку и отправьте мастеру. Приглашение
							можно отменить.
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-2.5'>
						<div className='flex items-center justify-between gap-2'>
							<h3 className='font-heading text-sm font-semibold'>
								Ожидают ответа
							</h3>
							<Badge variant='secondary'>{invitations.length}</Badge>
						</div>
						{loading ? (
							<div className='flex items-center justify-center py-4'>
								<Spinner className='size-4 text-muted-foreground' />
							</div>
						) : invitations.length === 0 ? (
							<p className='rounded-xl border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
								Приглашений пока нет.
							</p>
						) : (
							<div className='flex flex-col gap-2'>
								{invitations.map(invitation => (
									<div
										key={invitation.id}
										className='flex flex-col gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'
									>
										<div className='min-w-0'>
											<p className='truncate text-sm font-medium'>
												{invitation.email}
											</p>
											<p className='text-xs text-muted-foreground'>
												Ожидает ответа мастера
											</p>
										</div>
										<div className='flex flex-col gap-2 sm:flex-row'>
											<Input
												id={`invite-link-${invitation.id}`}
												readOnly
												value={getInviteLink(
													invitation.token,
												)}
												onFocus={event =>
													event.currentTarget.select()
												}
												placeholder='Загружаем ссылку...'
												aria-label={`Ссылка-приглашение для ${invitation.email}`}
												className='h-9 min-w-0 flex-1 rounded-lg px-3 text-xs'
											/>
											<div className='flex items-center gap-1.5'>
												<Button
													type='button'
													size='sm'
													disabled={
														!origin ||
														Boolean(pendingAction)
													}
													onClick={() =>
														void handleCopyInviteLink(
															invitation,
														)
													}
													className='h-9 rounded-lg'
												>
													<CopyIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													Скопировать
												</Button>
												<Button
													type='button'
													size='sm'
													variant='outline'
													disabled={Boolean(pendingAction)}
													onClick={() =>
														setConfirmTarget({
															kind: 'cancel-invitation',
															invitation,
														})
													}
													className='h-9 rounded-lg'
												>
													<XIcon
														aria-hidden='true'
														className='size-3.5'
													/>
													Отменить
												</Button>
											</div>
										</div>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>
			</div>

			{errorMessage && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{errorMessage}
				</p>
			)}

			{editingMaster && (
				<MasterEditDialog
					master={editingMaster}
					onClose={() => setEditingMaster(null)}
					onUpdated={updated => {
						setMasters(current =>
							current.map(master =>
								master.id === updated.id ? updated : master,
							),
						)
						setEditingMaster(null)
					}}
				/>
			)}

			{confirmDialog && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setConfirmTarget(null)
						}
					}}
					title={confirmDialog.title}
					description={confirmDialog.description}
					confirmLabel={confirmDialog.confirmLabel}
					pendingLabel={confirmDialog.pendingLabel}
					onConfirm={() => handleConfirmAction(confirmTarget!)}
				/>
			)}
		</section>
	)
}
