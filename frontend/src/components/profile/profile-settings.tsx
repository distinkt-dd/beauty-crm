'use client'

import { Building2Icon, CrownIcon, ScissorsIcon, UserRoundIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { SalonTeamManager } from '@/components/profile/salon-team-manager'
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
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import {
	getProfileErrorMessage,
	getProfileFieldErrors,
	profileApi,
	updateProfileSchema,
	type UserProfile,
} from '@/lib/profile'
import {
	getSalonsErrorMessage,
	salonsApi,
	updateSalonSchema,
} from '@/lib/salons'

const ROLE_LABELS = {
	OWNER: 'Владелец салона',
	MASTER: 'Мастер',
} as const

export function ProfileSettings({ profile }: { profile: UserProfile }) {
	const router = useRouter()
	const [currentProfile, setCurrentProfile] = useState(profile)
	const [name, setName] = useState(profile.name ?? '')
	const [nameError, setNameError] = useState<string | undefined>()
	const [profileError, setProfileError] = useState<string | null>(null)
	const [isProfilePending, setIsProfilePending] = useState(false)
	const [salonName, setSalonName] = useState(profile.salon?.name ?? '')
	const [salonError, setSalonError] = useState<string | undefined>()
	const [salonRequestError, setSalonRequestError] = useState<string | null>(
		null,
	)
	const [isSalonPending, setIsSalonPending] = useState(false)

	const role = currentProfile.role
	const salon = currentProfile.salon
	const isOwner = role === 'OWNER'

	async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isProfilePending) {
			return
		}

		const parsed = updateProfileSchema.safeParse({ name })
		if (!parsed.success) {
			setNameError(getProfileFieldErrors(parsed.error).name)
			setProfileError(null)
			return
		}

		setNameError(undefined)
		setProfileError(null)
		setIsProfilePending(true)
		try {
			const updated = await profileApi.update(parsed.data)
			setCurrentProfile(updated)
			setName(updated.name ?? '')
			toast.add({
				title: 'Профиль обновлён',
				description: 'Изменения сохранены.',
				type: 'success',
			})
			router.refresh()
		} catch (error) {
			setProfileError(getProfileErrorMessage(error))
		} finally {
			setIsProfilePending(false)
		}
	}

	async function handleSalonSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isSalonPending || !isOwner) {
			return
		}

		const parsed = updateSalonSchema.safeParse({ name: salonName })
		if (!parsed.success) {
			const issues = parsed.error.issues
			setSalonError(issues[0]?.message)
			setSalonRequestError(null)
			return
		}

		setSalonError(undefined)
		setSalonRequestError(null)
		setIsSalonPending(true)
		try {
			const updatedSalon = await salonsApi.updateCurrent(parsed.data)
			setCurrentProfile(current => ({
				...current,
				salon: {
					id: updatedSalon.id,
					name: updatedSalon.name,
					slug: updatedSalon.slug,
					role: updatedSalon.role,
				},
			}))
			setSalonName(updatedSalon.name)
			toast.add({
				title: 'Салон обновлён',
				description: 'Название салона сохранено.',
				type: 'success',
			})
			router.refresh()
		} catch (error) {
			setSalonRequestError(getSalonsErrorMessage(error))
		} finally {
			setIsSalonPending(false)
		}
	}

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-col gap-1.5'>
				<h1 className='font-heading text-2xl font-semibold tracking-tight'>
					Профиль
				</h1>
				<p className='text-sm text-muted-foreground'>
					Управляйте личными данными и настройками салона.
				</p>
			</div>

			<div className='grid gap-6 lg:grid-cols-2'>
				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<UserRoundIcon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Личные данные
						</CardTitle>
						<CardDescription>
							Имя отображается в кабинете и в интерфейсе салона.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form
							onSubmit={handleProfileSubmit}
							className='flex flex-col gap-4'
						>
							<FieldGroup className='gap-4'>
								<Field>
									<FieldLabel htmlFor='profile-email'>
										Email
									</FieldLabel>
									<Input
										id='profile-email'
										value={currentProfile.email}
										readOnly
										disabled
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor='profile-phone'>
										Телефон
									</FieldLabel>
									<Input
										id='profile-phone'
										value={currentProfile.phone}
										readOnly
										disabled
									/>
								</Field>
								<Field data-invalid={Boolean(nameError)}>
									<FieldLabel htmlFor='profile-name'>
										Имя
									</FieldLabel>
									<Input
										id='profile-name'
										name='name'
										autoComplete='name'
										placeholder='Например, Анна'
										className='h-11 rounded-lg px-3.5 text-sm'
										value={name}
										onChange={event => {
											setName(event.target.value)
											setNameError(undefined)
										}}
										aria-invalid={
											Boolean(nameError) || undefined
										}
										aria-describedby={
											nameError
												? 'profile-name-error'
												: undefined
										}
									/>
									<FieldError id='profile-name-error'>
										{nameError}
									</FieldError>
								</Field>
							</FieldGroup>
							{profileError && (
								<p
									role='alert'
									className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
								>
									{profileError}
								</p>
							)}
							<Button
								type='submit'
								disabled={isProfilePending}
								className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
							>
								{isProfilePending
									? 'Сохраняем...'
									: 'Сохранить имя'}
							</Button>
						</form>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className='flex items-center gap-2'>
							<Building2Icon
								aria-hidden='true'
								className='size-4 text-primary'
							/>
							Салон
						</CardTitle>
						<CardDescription>
							{isOwner
								? 'Название салона и ваша роль в нём.'
								: 'Информация о салоне и вашей роли в нём.'}
						</CardDescription>
					</CardHeader>
					<CardContent className='flex flex-col gap-4'>
						<div className='flex flex-wrap items-center gap-2 text-sm'>
							<span className='text-muted-foreground'>Роль:</span>
							<Badge variant='secondary'>
								{role === 'OWNER' ? (
									<CrownIcon
										aria-hidden='true'
										className='size-3'
									/>
								) : (
									<ScissorsIcon
										aria-hidden='true'
										className='size-3'
									/>
								)}
								{role ? ROLE_LABELS[role] : 'Не выбрана'}
							</Badge>
						</div>
						<form
							onSubmit={handleSalonSubmit}
							className='flex flex-col gap-4'
						>
							<FieldGroup className='gap-4'>
								<Field data-invalid={Boolean(salonError)}>
									<FieldLabel htmlFor='salon-name'>
										Название салона
									</FieldLabel>
									<Input
										id='salon-name'
										name='name'
										autoComplete='organization'
										placeholder='Например, Studio Beauty'
										className='h-11 rounded-lg px-3.5 text-sm'
										value={salonName}
										readOnly={!isOwner}
										disabled={!isOwner}
										onChange={event => {
											setSalonName(event.target.value)
											setSalonError(undefined)
										}}
										aria-invalid={
											Boolean(salonError) || undefined
										}
										aria-describedby={
											salonError
												? 'salon-name-error'
												: undefined
										}
									/>
									<FieldDescription>
										{isOwner
											? `Идентификатор салона: ${salon?.slug ?? '—'}`
											: 'Изменять название салона может только владелец.'}
									</FieldDescription>
									<FieldError id='salon-name-error'>
										{salonError}
									</FieldError>
								</Field>
							</FieldGroup>
							{salonRequestError && (
								<p
									role='alert'
									className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
								>
									{salonRequestError}
								</p>
							)}
							{isOwner && (
								<Button
									type='submit'
									disabled={isSalonPending}
									className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
								>
									{isSalonPending
										? 'Сохраняем...'
										: 'Сохранить салон'}
								</Button>
							)}
						</form>
					</CardContent>
				</Card>
			</div>

			{isOwner && <SalonTeamManager />}
		</section>
	)
}
