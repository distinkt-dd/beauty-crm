'use client'

import {
	CheckIcon,
	MailPlusIcon,
	UserPlusIcon,
	XIcon,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import {
	getSalonsErrorMessage,
	inviteMasterSchema,
	salonsApi,
	type SalonInvitation,
	type SalonJoinRequest,
} from '@/lib/salons'

export function SalonTeamManager() {
	const [requests, setRequests] = useState<SalonJoinRequest[]>([])
	const [invitations, setInvitations] = useState<SalonInvitation[]>([])
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [email, setEmail] = useState('')
	const [emailError, setEmailError] = useState<string | undefined>()
	const [pendingAction, setPendingAction] = useState<string | null>(null)

	useEffect(() => {
		let cancelled = false

		async function loadTeam() {
			try {
				const [loadedRequests, loadedInvitations] =
					await Promise.all([
						salonsApi.getJoinRequests(),
						salonsApi.getInvitations(),
					])
				if (cancelled) {
					return
				}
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
		const [loadedRequests, loadedInvitations] = await Promise.all([
			salonsApi.getJoinRequests(),
			salonsApi.getInvitations(),
		])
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
				title: 'Приглашение отправлено',
				description: `Мастер с почтой ${parsed.data.email} увидит приглашение в кабинете.`,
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

	return (
		<Card>
			<CardHeader>
				<CardTitle className='flex items-center gap-2'>
					<UserPlusIcon
						aria-hidden='true'
						className='size-4 text-primary'
					/>
					Команда салона
				</CardTitle>
				<CardDescription>
					Приглашайте мастеров по email и подтверждайте запросы на
					вступление.
				</CardDescription>
			</CardHeader>
			<CardContent className='flex flex-col gap-5'>
				<form onSubmit={handleInvite} className='flex flex-col gap-3'>
					<Field data-invalid={Boolean(emailError)}>
						<FieldLabel htmlFor='invite-master-email'>
							Пригласить мастера по email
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

				{loading ? (
					<div className='flex items-center justify-center py-6'>
						<Spinner className='size-4 text-muted-foreground' />
					</div>
				) : (
					<div className='grid gap-5 lg:grid-cols-2'>
						<div className='flex flex-col gap-2.5'>
							<div className='flex items-center justify-between gap-2'>
								<h3 className='font-heading text-sm font-semibold'>
									Запросы на вступление
								</h3>
								<Badge variant='secondary'>
									{requests.length}
								</Badge>
							</div>
							{requests.length === 0 ? (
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
													disabled={Boolean(
														pendingAction,
													)}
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
													disabled={Boolean(
														pendingAction,
													)}
													onClick={() => {
														void handleRequestAction(
															request.id,
															'reject',
														)
													}}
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
						</div>

						<div className='flex flex-col gap-2.5'>
							<div className='flex items-center justify-between gap-2'>
								<h3 className='font-heading text-sm font-semibold'>
									Отправленные приглашения
								</h3>
								<Badge variant='secondary'>
									{invitations.length}
								</Badge>
							</div>
							{invitations.length === 0 ? (
								<p className='rounded-xl border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
									Приглашений пока нет.
								</p>
							) : (
								<div className='flex flex-col gap-2'>
									{invitations.map(invitation => (
										<div
											key={invitation.id}
											className='flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'
										>
											<div className='min-w-0'>
												<p className='truncate text-sm font-medium'>
													{invitation.email}
												</p>
												<p className='text-xs text-muted-foreground'>
													Ожидает ответа мастера
												</p>
											</div>
											<Badge variant='secondary'>
												Отправлено
											</Badge>
										</div>
									))}
								</div>
							)}
						</div>
					</div>
				)}

				{errorMessage && (
					<p
						role='alert'
						className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
					>
						{errorMessage}
					</p>
				)}
			</CardContent>
		</Card>
	)
}
