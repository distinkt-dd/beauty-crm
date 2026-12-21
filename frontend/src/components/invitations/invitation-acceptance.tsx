'use client'

import {
	Building2Icon,
	CheckCircle2Icon,
	LogInIcon,
	MailIcon,
	UserPlusIcon,
	XCircleIcon,
} from 'lucide-react'
import Link from 'next/link'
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
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Toaster, toast } from '@/components/ui/toast'
import {
	acceptInvitationSchema,
	getProfileErrorMessage,
	profileApi,
	type InvitationInfo,
} from '@/lib/profile'

const STATUS_LABELS: Record<InvitationInfo['status'], string> = {
	PENDING: 'Ожидает ответа',
	ACCEPTED: 'Принято',
	DECLINED: 'Отклонено',
}

export function InvitationAcceptance({
	token,
	invitation,
	userEmail,
	currentName,
}: {
	token: string
	invitation: InvitationInfo
	userEmail: string | null
	currentName: string | null
}) {
	const router = useRouter()
	const [name, setName] = useState(currentName ?? '')
	const [nameError, setNameError] = useState<string | undefined>()
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [pendingAction, setPendingAction] = useState<
		'accept' | 'decline' | null
	>(null)
	const [status, setStatus] = useState<InvitationInfo['status']>(
		invitation.status,
	)

	const nextPath = `/invite/${token}`
	const loginHref = `/login?next=${encodeURIComponent(nextPath)}`
	const registerHref = `/register?next=${encodeURIComponent(nextPath)}`
	const emailMatches =
		userEmail !== null &&
		userEmail.trim().toLowerCase() === invitation.email.toLowerCase()

	async function handleAccept(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (pendingAction) {
			return
		}
		const parsed = acceptInvitationSchema.safeParse({
			name: name.trim() || undefined,
		})
		if (!parsed.success) {
			setNameError(parsed.error.issues[0]?.message)
			return
		}

		setNameError(undefined)
		setErrorMessage(null)
		setPendingAction('accept')
		try {
			await profileApi.acceptInvitationByToken(token, parsed.data)
			toast.add({
				title: 'Вы присоединились к салону',
				description: `Салон «${invitation.salonName}» теперь доступен в кабинете.`,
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

	async function handleDecline() {
		if (pendingAction) {
			return
		}
		setErrorMessage(null)
		setPendingAction('decline')
		try {
			await profileApi.declineInvitationByToken(token)
			setStatus('DECLINED')
			toast.add({
				title: 'Приглашение отклонено',
				type: 'info',
			})
			router.refresh()
		} catch (error) {
			setErrorMessage(getProfileErrorMessage(error))
		} finally {
			setPendingAction(null)
		}
	}

	return (
		<main className='relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-surface-warm px-4 py-10 sm:px-6'>
			<div
				aria-hidden='true'
				className='pointer-events-none absolute inset-0 -z-10'
			>
				<div className='absolute -top-24 -left-20 size-72 rounded-full bg-primary/10 blur-3xl' />
				<div className='absolute -right-20 -bottom-24 size-80 rounded-full bg-primary/10 blur-3xl' />
			</div>
			<Card className='w-full max-w-[30rem] shadow-card'>
				<CardHeader>
					<Badge variant='secondary' className='w-fit'>
						Приглашение мастера
					</Badge>
					<CardTitle className='mt-2 flex items-center gap-2 font-heading text-2xl'>
						<Building2Icon
							aria-hidden='true'
							className='size-5 text-primary'
						/>
						{invitation.salonName}
					</CardTitle>
					<CardDescription className='flex items-center gap-1.5'>
						<MailIcon
							aria-hidden='true'
							className='size-3.5 shrink-0'
						/>
						Приглашение для {invitation.email}
					</CardDescription>
				</CardHeader>
				<CardContent className='flex flex-col gap-4'>
					<div className='flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/60 px-3.5 py-3'>
						<span className='text-sm text-muted-foreground'>
							Статус приглашения
						</span>
						<Badge variant='secondary'>
							{STATUS_LABELS[status]}
						</Badge>
					</div>

					{status !== 'PENDING' ? (
						<div className='flex flex-col gap-3'>
							<p className='flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-3 text-sm text-muted-foreground'>
								{status === 'ACCEPTED' ? (
									<CheckCircle2Icon
										aria-hidden='true'
										className='mt-0.5 size-4 shrink-0 text-success'
									/>
								) : (
									<XCircleIcon
										aria-hidden='true'
										className='mt-0.5 size-4 shrink-0 text-muted-foreground'
									/>
								)}
								{status === 'ACCEPTED'
									? 'Это приглашение уже принято. Салон доступен в личном кабинете.'
									: 'Это приглашение уже отклонено или отменено владельцем салона.'}
							</p>
							<Button
								nativeButton={false}
								render={<Link href='/dashboard' />}
								className='h-10 w-full rounded-lg'
							>
								Перейти в кабинет
							</Button>
						</div>
					) : !userEmail ? (
						<div className='flex flex-col gap-3'>
							<p className='rounded-lg border border-primary/15 bg-accent/40 px-3.5 py-3 text-sm text-accent-foreground'>
								Войдите или зарегистрируйтесь с email{' '}
								<span className='font-semibold'>
									{invitation.email}
								</span>
								, чтобы принять приглашение. После входа вы
								сразу вернётесь на эту страницу.
							</p>
							<Button
								nativeButton={false}
								render={<Link href={loginHref} />}
								className='h-10 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
							>
								<LogInIcon
									aria-hidden='true'
									className='size-4'
								/>
								Войти
							</Button>
							<Button
								variant='outline'
								nativeButton={false}
								render={<Link href={registerHref} />}
								className='h-10 w-full rounded-lg'
							>
								<UserPlusIcon
									aria-hidden='true'
									className='size-4'
								/>
								Зарегистрироваться
							</Button>
						</div>
					) : !emailMatches ? (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive'
						>
							Вы вошли как {userEmail}, а приглашение отправлено
							на {invitation.email}. Войдите под нужным email,
							чтобы принять приглашение.
						</p>
					) : (
						<form
							onSubmit={handleAccept}
							className='flex flex-col gap-4'
						>
							<Field data-invalid={Boolean(nameError)}>
								<FieldLabel htmlFor='invitation-name'>
									Ваше имя
								</FieldLabel>
								<Input
									id='invitation-name'
									name='name'
									autoComplete='name'
									placeholder='Например, Ирина Петрова'
									maxLength={100}
									className='h-10 rounded-lg px-3.5 text-sm'
									value={name}
									onChange={event => {
										setName(event.target.value)
										setNameError(undefined)
									}}
									aria-invalid={
										Boolean(nameError) || undefined
									}
								/>
								<FieldDescription>
									Имя будет отображаться клиентам при
									записи.
								</FieldDescription>
								<FieldError>{nameError}</FieldError>
							</Field>

							{errorMessage && (
								<p
									role='alert'
									className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
								>
									{errorMessage}
								</p>
							)}

							<div className='flex flex-col gap-2 sm:flex-row'>
								<Button
									type='submit'
									disabled={Boolean(pendingAction)}
									className='h-10 flex-1 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
								>
									<CheckCircle2Icon
										aria-hidden='true'
										className='size-4'
									/>
									{pendingAction === 'accept'
										? 'Присоединяем...'
										: 'Принять и войти в салон'}
								</Button>
								<Button
									type='button'
									variant='outline'
									disabled={Boolean(pendingAction)}
									onClick={() => void handleDecline()}
									className='h-10 rounded-lg sm:w-auto'
								>
									<XCircleIcon
										aria-hidden='true'
										className='size-4'
									/>
									{pendingAction === 'decline'
										? 'Отклоняем...'
										: 'Отклонить'}
								</Button>
							</div>
						</form>
					)}
				</CardContent>
			</Card>
			<Toaster />
		</main>
	)
}
