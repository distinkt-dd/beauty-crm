'use client'

import {
	CrownIcon,
	MailIcon,
	ScissorsIcon,
	SearchIcon,
	type LucideIcon,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import {
	getProfileErrorMessage,
	getProfileFieldErrors,
	profileApi,
	setupProfileSchema,
	type MasterJoinMode,
	type ProfileFieldErrors,
	type ProfileRole,
	type UserProfile,
} from '@/lib/profile'
import { cn } from '@/lib/utils'

type RoleOption = {
	value: ProfileRole
	title: string
	description: string
	icon: LucideIcon
}

type JoinModeOption = {
	value: MasterJoinMode
	title: string
	description: string
	icon: LucideIcon
}

const ROLE_OPTIONS: readonly RoleOption[] = [
	{
		value: 'OWNER',
		title: 'Владелец салона',
		description:
			'Управляйте салоном, подключайте модули и отслеживайте показатели.',
		icon: CrownIcon,
	},
	{
		value: 'MASTER',
		title: 'Мастер',
		description:
			'Работайте в своём кабинете: расписание, записи и личные показатели.',
		icon: ScissorsIcon,
	},
]

const JOIN_MODE_OPTIONS: readonly JoinModeOption[] = [
	{
		value: 'REQUEST',
		title: 'Отправить запрос в салон',
		description:
			'Укажите ID салона — владелец получит запрос и подтвердит вступление.',
		icon: SearchIcon,
	},
	{
		value: 'INVITATION',
		title: 'Ждать приглашение',
		description:
			'Владелец салона сам отправит приглашение на ваш email.',
		icon: MailIcon,
	},
]

export function OnboardingForm({ profile }: { profile: UserProfile }) {
	const router = useRouter()
	const [name, setName] = useState(profile.name ?? '')
	const [role, setRole] = useState<ProfileRole | null>(profile.role)
	const [joinMode, setJoinMode] = useState<MasterJoinMode | null>(null)
	const [salonName, setSalonName] = useState(profile.salon?.name ?? '')
	const [salonId, setSalonId] = useState('')
	const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({})
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [isPending, setIsPending] = useState(false)

	const clearFieldError = (field: keyof ProfileFieldErrors) => {
		setFieldErrors(current => ({ ...current, [field]: undefined }))
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		const payload =
			role === 'OWNER'
				? { name, role: 'OWNER' as const, salonName }
				: {
						name,
						role: role ?? '',
						joinMode: joinMode ?? undefined,
						salonId:
							joinMode === 'REQUEST' ? salonId : undefined,
					}

		const parsed = setupProfileSchema.safeParse(payload)
		if (!parsed.success) {
			setFieldErrors(getProfileFieldErrors(parsed.error))
			setErrorMessage(null)
			return
		}

		setFieldErrors({})
		setErrorMessage(null)
		setIsPending(true)
		try {
			const updatedProfile = await profileApi.setup(parsed.data)
			if (updatedProfile.salon) {
				toast.add({
					title: 'Профиль настроен',
					description: 'Личный кабинет готов к работе.',
					type: 'success',
				})
				router.replace('/dashboard')
				router.refresh()
				return
			}

			toast.add({
				title: 'Профиль настроен',
				description:
					updatedProfile.joinRequest?.status === 'PENDING'
						? 'Запрос на вступление отправлен владельцу салона.'
						: 'Ожидайте приглашение от владельца салона.',
				type: 'success',
			})
			router.replace('/onboarding')
			router.refresh()
		} catch (error) {
			setErrorMessage(getProfileErrorMessage(error))
		} finally {
			setIsPending(false)
		}
	}

	return (
		<form onSubmit={handleSubmit} className='flex flex-col gap-5'>
			<FieldGroup className='gap-5'>
				<Field data-invalid={Boolean(fieldErrors.role)}>
					<FieldLabel>Кем вы работаете в салоне?</FieldLabel>
					<div className='grid gap-3 sm:grid-cols-2'>
						{ROLE_OPTIONS.map(option => {
							const RoleIcon = option.icon
							const isSelected = role === option.value
							return (
								<button
									key={option.value}
									type='button'
									aria-pressed={isSelected}
									onClick={() => {
										setRole(option.value)
										clearFieldError('role')
										clearFieldError('joinMode')
										clearFieldError('salonId')
										clearFieldError('salonName')
									}}
									className={cn(
										'flex h-full flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
										isSelected
											? 'border-primary bg-accent/60 shadow-brand'
											: 'border-border bg-card hover:border-primary/40 hover:bg-muted/40',
									)}
								>
									<span
										className={cn(
											'flex size-9 items-center justify-center rounded-lg',
											isSelected
												? 'bg-primary text-primary-foreground'
												: 'bg-accent text-accent-foreground',
										)}
									>
										<RoleIcon
											aria-hidden='true'
											className='size-4'
										/>
									</span>
									<span className='font-heading text-sm font-semibold tracking-tight'>
										{option.title}
									</span>
									<span className='text-xs leading-relaxed text-muted-foreground'>
										{option.description}
									</span>
								</button>
							)
						})}
					</div>
					<FieldError>{fieldErrors.role}</FieldError>
				</Field>
				<Field data-invalid={Boolean(fieldErrors.name)}>
					<FieldLabel htmlFor='onboarding-name'>Ваше имя</FieldLabel>
					<Input
						id='onboarding-name'
						name='name'
						autoComplete='name'
						placeholder='Например, Анна'
						className='h-11 rounded-lg px-3.5 text-sm'
						value={name}
						onChange={event => {
							setName(event.target.value)
							clearFieldError('name')
						}}
						aria-invalid={Boolean(fieldErrors.name) || undefined}
						aria-describedby={
							fieldErrors.name ? 'onboarding-name-error' : undefined
						}
					/>
					<FieldError id='onboarding-name-error'>
						{fieldErrors.name}
					</FieldError>
				</Field>
				{role === 'OWNER' && (
					<Field data-invalid={Boolean(fieldErrors.salonName)}>
						<FieldLabel htmlFor='onboarding-salon'>
							Название салона
						</FieldLabel>
						<Input
							id='onboarding-salon'
							name='salonName'
							autoComplete='organization'
							placeholder='Например, Studio Beauty'
							className='h-11 rounded-lg px-3.5 text-sm'
							value={salonName}
							onChange={event => {
								setSalonName(event.target.value)
								clearFieldError('salonName')
							}}
							aria-invalid={
								Boolean(fieldErrors.salonName) || undefined
							}
							aria-describedby={
								fieldErrors.salonName
									? 'onboarding-salon-error'
									: undefined
							}
						/>
						<FieldDescription>
							Это название будет отображаться в вашем личном
							кабинете.
						</FieldDescription>
						<FieldError id='onboarding-salon-error'>
							{fieldErrors.salonName}
						</FieldError>
					</Field>
				)}
				{role === 'MASTER' && (
					<>
						<Field data-invalid={Boolean(fieldErrors.joinMode)}>
							<FieldLabel>
								Как вступить в салон?
							</FieldLabel>
							<div className='grid gap-3 sm:grid-cols-2'>
								{JOIN_MODE_OPTIONS.map(option => {
									const ModeIcon = option.icon
									const isSelected =
										joinMode === option.value
									return (
										<button
											key={option.value}
											type='button'
											aria-pressed={isSelected}
											onClick={() => {
												setJoinMode(option.value)
												clearFieldError('joinMode')
												clearFieldError('salonId')
											}}
											className={cn(
												'flex h-full flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
												isSelected
													? 'border-primary bg-accent/60 shadow-brand'
													: 'border-border bg-card hover:border-primary/40 hover:bg-muted/40',
											)}
										>
											<span
												className={cn(
													'flex size-9 items-center justify-center rounded-lg',
													isSelected
														? 'bg-primary text-primary-foreground'
														: 'bg-accent text-accent-foreground',
												)}
											>
												<ModeIcon
													aria-hidden='true'
													className='size-4'
												/>
											</span>
											<span className='font-heading text-sm font-semibold tracking-tight'>
												{option.title}
											</span>
											<span className='text-xs leading-relaxed text-muted-foreground'>
												{option.description}
											</span>
										</button>
									)
								})}
							</div>
							<FieldError>{fieldErrors.joinMode}</FieldError>
						</Field>
						{joinMode === 'REQUEST' && (
							<Field data-invalid={Boolean(fieldErrors.salonId)}>
								<FieldLabel htmlFor='onboarding-salon-id'>
									ID салона
								</FieldLabel>
								<Input
									id='onboarding-salon-id'
									name='salonId'
									placeholder='UUID салона или идентификатор'
									className='h-11 rounded-lg px-3.5 text-sm'
									value={salonId}
									onChange={event => {
										setSalonId(event.target.value)
										clearFieldError('salonId')
									}}
									aria-invalid={
										Boolean(fieldErrors.salonId) || undefined
									}
									aria-describedby={
										fieldErrors.salonId
											? 'onboarding-salon-id-error'
											: undefined
									}
								/>
								<FieldDescription>
									ID салона можно узнать у владельца салона.
								</FieldDescription>
								<FieldError id='onboarding-salon-id-error'>
									{fieldErrors.salonId}
								</FieldError>
							</Field>
						)}
						{joinMode === 'INVITATION' && (
							<p className='rounded-xl border border-border bg-muted/40 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground'>
								Пока владелец не отправит приглашение, аккаунт
								останется пустым. Приглашение придёт на{' '}
								<span className='font-medium text-foreground'>
									{profile.email}
								</span>
								.
							</p>
						)}
					</>
				)}
			</FieldGroup>
			{errorMessage && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{errorMessage}
				</p>
			)}
			<Button
				type='submit'
				disabled={isPending}
				className='h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
			>
				{isPending ? 'Сохраняем...' : 'Настроить профиль'}
			</Button>
		</form>
	)
}
