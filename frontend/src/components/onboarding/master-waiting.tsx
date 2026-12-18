'use client'

import {
	Building2Icon,
	CheckIcon,
	ClockIcon,
	MailIcon,
	RefreshCwIcon,
	SendIcon,
	XIcon,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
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
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import {
	getProfileErrorMessage,
	joinSalonSchema,
	profileApi,
	type UserProfile,
} from '@/lib/profile'

type WaitingConfirmTarget =
	| { kind: 'cancel-request' }
	| { kind: 'decline-invitation'; invitationId: string; salonName: string }

export function MasterWaiting({ profile }: { profile: UserProfile }) {
	const router = useRouter()
	const [salonId, setSalonId] = useState('')
	const [salonIdError, setSalonIdError] = useState<string | undefined>()
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [pendingAction, setPendingAction] = useState<string | null>(null)
	const [confirmTarget, setConfirmTarget] =
		useState<WaitingConfirmTarget | null>(null)

	const pendingRequest =
		profile.joinRequest?.status === 'PENDING'
			? profile.joinRequest
			: null
	const lastRequest =
		profile.joinRequest && profile.joinRequest.status !== 'PENDING'
			? profile.joinRequest
			: null

	async function handleJoinRequest(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (pendingAction) {
			return
		}

		const parsed = joinSalonSchema.safeParse({ salonId })
		if (!parsed.success) {
			setSalonIdError(parsed.error.issues[0]?.message)
			return
		}

		setSalonIdError(undefined)
		setErrorMessage(null)
		setPendingAction('request')
		try {
			await profileApi.requestJoinSalon(parsed.data)
			setSalonId('')
			toast.add({
				title: 'Запрос отправлен',
				description: 'Владелец салона получил запрос на вступление.',
				type: 'success',
			})
			router.refresh()
		} catch (error) {
			setErrorMessage(getProfileErrorMessage(error))
		} finally {
			setPendingAction(null)
		}
	}

	async function handleCancelRequest() {
		if (pendingAction) {
			return
		}

		setErrorMessage(null)
		setPendingAction('cancel')
		try {
			await profileApi.cancelJoinRequest()
			toast.add({
				title: 'Запрос отменён',
				description: 'Вы можете отправить запрос в другой салон.',
				type: 'info',
			})
			router.refresh()
		} catch (error) {
			setErrorMessage(getProfileErrorMessage(error))
			throw error
		} finally {
			setPendingAction(null)
		}
	}

	async function handleAcceptInvitation(invitationId: string) {
		if (pendingAction) {
			return
		}

		setErrorMessage(null)
		setPendingAction(`accept:${invitationId}`)
		try {
			const updatedProfile =
				await profileApi.acceptInvitation(invitationId)
			toast.add({
				title: 'Вы вступили в салон',
				description: updatedProfile.salon?.name
					? `Салон «${updatedProfile.salon.name}» теперь доступен.`
					: 'Добро пожаловать в салон!',
				type: 'success',
			})
			router.replace('/dashboard')
			router.refresh()
		} catch (error) {
			setErrorMessage(getProfileErrorMessage(error))
		} finally {
			setPendingAction(null)
		}
	}

	async function handleDeclineInvitation(invitationId: string) {
		if (pendingAction) {
			return
		}

		setErrorMessage(null)
		setPendingAction(`decline:${invitationId}`)
		try {
			await profileApi.declineInvitation(invitationId)
			toast.add({
				title: 'Приглашение отклонено',
				type: 'info',
			})
			router.refresh()
		} catch (error) {
			setErrorMessage(getProfileErrorMessage(error))
			throw error
		} finally {
			setPendingAction(null)
		}
	}

	return (
		<section className='flex flex-col gap-5'>
			<div className='flex flex-col gap-2'>
				<span className='inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground'>
					<ClockIcon aria-hidden='true' className='size-3.5' />
					Личный кабинет мастера
				</span>
				<h2 className='font-heading text-xl font-bold tracking-tight'>
					Доступ к салону пока закрыт
				</h2>
				<p className='text-sm leading-relaxed text-muted-foreground'>
					Аккаунт{' '}
					<span className='font-medium text-foreground'>
						{profile.email}
					</span>{' '}
					создан. Чтобы открыть кабинет, отправьте запрос в салон
					или примите приглашение владельца.
				</p>
			</div>

			{profile.invitations.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<MailIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Приглашения от салонов
						</CardTitle>
						<CardDescription>
							Примите приглашение, чтобы получить доступ к салону.
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-3'>
						{profile.invitations.map(invitation => (
							<div
								key={invitation.id}
								className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'
							>
								<div className='flex min-w-0 items-center gap-3'>
									<span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
										<Building2Icon
											aria-hidden='true'
											className='size-4'
										/>
									</span>
									<div className='min-w-0'>
										<p className='truncate font-heading text-sm font-semibold'>
											{invitation.salonName}
										</p>
										<p className='text-xs text-muted-foreground'>
											Приглашение на {invitation.email}
										</p>
									</div>
								</div>
								<div className='flex items-center gap-2'>
									<Button
										type='button'
										size='sm'
										disabled={Boolean(pendingAction)}
										onClick={() => {
											void handleAcceptInvitation(
												invitation.id,
											)
										}}
										className='rounded-lg'
									>
										<CheckIcon
											aria-hidden='true'
											className='size-3.5'
										/>
										{ pendingAction ===
										`accept:${invitation.id}`
											? 'Принимаем...'
											: 'Принять'}
									</Button>
									<Button
										type='button'
										size='sm'
										variant='outline'
										disabled={Boolean(pendingAction)}
										onClick={() => {
											setConfirmTarget({
												kind: 'decline-invitation',
												invitationId: invitation.id,
												salonName: invitation.salonName,
											})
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
					</CardContent>
				</Card>
			)}

			{pendingRequest ? (
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<SendIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Запрос на вступление
						</CardTitle>
						<CardDescription>
							Запрос отправлен владельцу салона.
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-4'>
						<div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 p-3'>
							<div className='flex min-w-0 items-center gap-3'>
								<span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground'>
									<Building2Icon
										aria-hidden='true'
										className='size-4'
									/>
								</span>
								<div className='min-w-0'>
									<p className='truncate font-heading text-sm font-semibold'>
										{pendingRequest.salonName}
									</p>
									<p className='truncate text-xs text-muted-foreground'>
										ID салона: {pendingRequest.salonId}
									</p>
								</div>
							</div>
							<Badge variant='secondary'>
								Ожидает подтверждения
							</Badge>
						</div>
						<Button
							type='button'
							variant='outline'
							disabled={Boolean(pendingAction)}
							onClick={() => {
								setConfirmTarget({ kind: 'cancel-request' })
							}}
							className='w-fit rounded-lg'
						>
							{pendingAction === 'cancel'
								? 'Отменяем...'
								: 'Отменить запрос'}
						</Button>
					</CardContent>
				</Card>
			) : (
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<SendIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Отправить запрос в салон
						</CardTitle>
						<CardDescription>
							Введите ID салона, в который хотите вступить.
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-3'>
						{lastRequest?.status === 'REJECTED' && (
							<p className='rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive'>
								Запрос в салон «{lastRequest.salonName}» был
								отклонён. Можно отправить новый запрос.
							</p>
						)}
						<form
							onSubmit={handleJoinRequest}
							className='flex flex-col gap-3'
						>
							<Field data-invalid={Boolean(salonIdError)}>
								<FieldLabel htmlFor='waiting-salon-id'>
									ID салона
								</FieldLabel>
								<Input
									id='waiting-salon-id'
									name='salonId'
									placeholder='UUID салона или идентификатор'
									className='h-11 rounded-lg px-3.5 text-sm'
									value={salonId}
									onChange={event => {
										setSalonId(event.target.value)
										setSalonIdError(undefined)
									}}
									aria-invalid={
										Boolean(salonIdError) || undefined
									}
								/>
								<FieldDescription>
									ID салона можно узнать у владельца.
								</FieldDescription>
								<FieldError>{salonIdError}</FieldError>
							</Field>
							<Button
								type='submit'
								disabled={Boolean(pendingAction)}
								className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
							>
								{pendingAction === 'request'
									? 'Отправляем...'
									: 'Отправить запрос'}
							</Button>
						</form>
					</CardContent>
				</Card>
			)}

			{errorMessage && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{errorMessage}
				</p>
			)}

			<div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/15 bg-accent/30 px-3.5 py-3'>
				<p className='text-xs leading-relaxed text-muted-foreground'>
					Владелец салона может прислать приглашение на{' '}
					<span className='font-medium text-foreground'>
						{profile.email}
					</span>
					.
				</p>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() => router.refresh()}
					className='rounded-lg'
				>
					<RefreshCwIcon
						aria-hidden='true'
						className='size-3.5'
					/>
					Обновить
				</Button>
			</div>

			{confirmTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setConfirmTarget(null)
						}
					}}
					title={
						confirmTarget.kind === 'cancel-request'
							? 'Отменить запрос на вступление?'
							: 'Отклонить приглашение?'
					}
					description={
						confirmTarget.kind === 'cancel-request'
							? `Запрос в салон «${pendingRequest?.salonName ?? 'салон'}» будет отменён. Вы сможете отправить новый запрос позже.`
							: `Приглашение салона «${confirmTarget.salonName}» будет отклонено. Владелец сможет отправить новое приглашение.`
					}
					confirmLabel={
						confirmTarget.kind === 'cancel-request'
							? 'Отменить запрос'
							: 'Отклонить'
					}
					pendingLabel={
						confirmTarget.kind === 'cancel-request'
							? 'Отменяем...'
							: 'Отклоняем...'
					}
					onConfirm={async () => {
						if (confirmTarget.kind === 'cancel-request') {
							await handleCancelRequest()
						} else {
							await handleDeclineInvitation(
								confirmTarget.invitationId,
							)
						}
					}}
				/>
			)}
		</section>
	)
}
