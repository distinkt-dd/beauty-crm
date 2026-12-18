'use client'

import {
	Building2Icon,
	CameraIcon,
	CrownIcon,
	ImagePlusIcon,
	LogOutIcon,
	ScissorsIcon,
	Trash2Icon,
	UserRoundIcon,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'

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
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { UserAvatar } from '@/components/ui/user-avatar'
import { authSession } from '@/lib/auth'
import {
	ACCEPTED_IMAGE_ACCEPT,
	SHOWCASE_MAX_PHOTOS,
	getProfileErrorMessage,
	getProfileFieldErrors,
	profileApi,
	resolveMediaUrl,
	updateProfileSchema,
	validateImageFile,
	type ProfileShowcasePhoto,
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

type ConfirmTarget =
	| { kind: 'avatar' }
	| { kind: 'showcase-photo'; photo: ProfileShowcasePhoto }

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
	const [isLogoutPending, setIsLogoutPending] = useState(false)
	const [isAvatarPending, setIsAvatarPending] = useState(false)
	const [avatarError, setAvatarError] = useState<string | null>(null)
	const avatarInputRef = useRef<HTMLInputElement>(null)
	const [isShowcasePending, setIsShowcasePending] = useState(false)
	const [showcaseError, setShowcaseError] = useState<string | null>(null)
	const showcaseInputRef = useRef<HTMLInputElement>(null)
	const [previewPhoto, setPreviewPhoto] = useState<ProfileShowcasePhoto | null>(
		null,
	)
	const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null)

	const role = currentProfile.role
	const salon = currentProfile.salon
	const isOwner = role === 'OWNER'
	const showcasePhotos = currentProfile.showcasePhotos
	const showcaseRemaining = Math.max(
		0,
		SHOWCASE_MAX_PHOTOS - showcasePhotos.length,
	)

	function syncProfile(updated: UserProfile) {
		setCurrentProfile(updated)
	}

	async function handleLogout() {
		if (isLogoutPending) {
			return
		}

		setIsLogoutPending(true)
		try {
			await authSession.logout()
			router.replace('/login')
			router.refresh()
		} catch {
			setIsLogoutPending(false)
			toast.add({
				title: 'Не удалось выйти из аккаунта',
				description: 'Попробуйте ещё раз.',
				type: 'error',
			})
		}
	}

	async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file || isAvatarPending) {
			return
		}

		const validationError = validateImageFile(file)
		if (validationError) {
			setAvatarError(validationError)
			return
		}

		setAvatarError(null)
		setIsAvatarPending(true)
		try {
			const updated = await profileApi.uploadAvatar(file)
			syncProfile(updated)
			toast.add({
				title: 'Фото профиля обновлено',
				description: 'Изображение сжато в WebP и сохранено.',
				type: 'success',
			})
			router.refresh()
		} catch (error) {
			setAvatarError(getProfileErrorMessage(error))
		} finally {
			setIsAvatarPending(false)
		}
	}

	async function handleShowcaseChange(event: ChangeEvent<HTMLInputElement>) {
		const files = Array.from(event.target.files ?? [])
		event.target.value = ''
		if (files.length === 0 || isShowcasePending) {
			return
		}

		if (showcaseRemaining <= 0) {
			setShowcaseError(
				`Достигнут лимит: не более ${SHOWCASE_MAX_PHOTOS} фотографий для витрины!`,
			)
			return
		}
		if (files.length > showcaseRemaining) {
			setShowcaseError(
				`Можно добавить ещё ${showcaseRemaining} фото — лимит ${SHOWCASE_MAX_PHOTOS} фотографий!`,
			)
			return
		}

		for (const file of files) {
			const validationError = validateImageFile(file)
			if (validationError) {
				setShowcaseError(`${file.name}: ${validationError}`)
				return
			}
		}

		setShowcaseError(null)
		setIsShowcasePending(true)
		let updatedProfile = currentProfile
		let uploadedCount = 0
		try {
			for (const file of files) {
				updatedProfile = await profileApi.addShowcasePhoto(file)
				uploadedCount += 1
			}
			syncProfile(updatedProfile)
			toast.add({
				title:
					uploadedCount === 1
						? 'Фото добавлено на витрину'
						: 'Фото добавлены на витрину',
				description: `Фотографий на витрине: ${updatedProfile.showcasePhotos.length} из ${SHOWCASE_MAX_PHOTOS}.`,
				type: 'success',
			})
			router.refresh()
		} catch (error) {
			setShowcaseError(getProfileErrorMessage(error))
			if (uploadedCount > 0) {
				syncProfile(updatedProfile)
				router.refresh()
			}
		} finally {
			setIsShowcasePending(false)
		}
	}

	async function handleConfirmAction(target: ConfirmTarget) {
		try {
			if (target.kind === 'avatar') {
				const updated = await profileApi.deleteAvatar()
				syncProfile(updated)
				toast.add({
					title: 'Фото профиля удалено',
					description: 'Теперь используется заглушка с инициалами.',
					type: 'info',
				})
			} else {
				const updated = await profileApi.deleteShowcasePhoto(
					target.photo.id,
				)
				syncProfile(updated)
				if (previewPhoto?.id === target.photo.id) {
					setPreviewPhoto(null)
				}
				toast.add({
					title: 'Фото удалено с витрины',
					type: 'info',
				})
			}
			router.refresh()
		} catch (error) {
			const message = getProfileErrorMessage(error)
			if (target.kind === 'avatar') {
				setAvatarError(message)
			} else {
				setShowcaseError(message)
			}
			toast.add({
				title: 'Не удалось удалить фото',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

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
			<div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
				<div className='flex flex-col gap-1.5'>
					<h1 className='font-heading text-2xl font-semibold tracking-tight'>
						Профиль
					</h1>
					<p className='text-sm text-muted-foreground'>
						Управляйте личными данными и настройками салона.
					</p>
				</div>
				<Button
					type='button'
					variant='outline'
					disabled={isLogoutPending}
					onClick={() => {
						void handleLogout()
					}}
					className='w-fit rounded-lg'
				>
					<LogOutIcon aria-hidden='true' className='size-4' />
					{isLogoutPending ? 'Выходим...' : 'Выйти из аккаунта'}
				</Button>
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
					<CardContent className='flex flex-col gap-5'>
						<div className='flex flex-col gap-3 rounded-xl border border-border bg-surface-warm/60 p-3 sm:flex-row sm:items-center'>
							<UserAvatar
								name={currentProfile.name}
								email={currentProfile.email}
								avatarUrl={currentProfile.avatarUrl}
								className='size-16'
								fallbackClassName='text-lg'
							/>
							<div className='flex min-w-0 flex-1 flex-col gap-2'>
								<div>
									<p className='text-sm font-medium'>
										Фото профиля
									</p>
									<p className='text-xs text-muted-foreground'>
										Показывается в шапке кабинета. Без фото
										используется заглушка с инициалами.
									</p>
								</div>
								<div className='flex flex-wrap items-center gap-2'>
									<input
										ref={avatarInputRef}
										type='file'
										accept={ACCEPTED_IMAGE_ACCEPT}
										className='hidden'
										onChange={event => {
											void handleAvatarChange(event)
										}}
									/>
									<Button
										type='button'
										size='sm'
										variant='outline'
										disabled={isAvatarPending}
										onClick={() =>
											avatarInputRef.current?.click()
										}
										className='rounded-lg'
									>
										{isAvatarPending ? (
											<Spinner className='size-3.5' />
										) : (
											<CameraIcon
												aria-hidden='true'
												className='size-3.5'
											/>
										)}
										{isAvatarPending
											? 'Загружаем...'
											: currentProfile.avatarUrl
												? 'Заменить фото'
												: 'Загрузить фото'}
									</Button>
									{currentProfile.avatarUrl && (
										<Button
											type='button'
											size='sm'
											variant='destructive'
											disabled={isAvatarPending}
											onClick={() =>
												setConfirmTarget({
													kind: 'avatar',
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
									)}
								</div>
								<p className='text-xs text-muted-foreground'>
									До 7 МБ, JPEG, PNG, WebP, GIF или AVIF.
									Сервер автоматически сжимает фото в WebP.
								</p>
								{avatarError && (
									<p
										role='alert'
										className='text-xs text-destructive'
									>
										{avatarError}
									</p>
								)}
							</div>
						</div>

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

			<Card>
				<CardHeader>
					<div className='flex flex-wrap items-start justify-between gap-3'>
						<div className='flex flex-col gap-1.5'>
							<CardTitle className='flex items-center gap-2'>
								<ImagePlusIcon
									aria-hidden='true'
									className='size-4 text-primary'
								/>
								Фотографии для витрины
							</CardTitle>
							<CardDescription>
								Добавьте до {SHOWCASE_MAX_PHOTOS} фотографий —
								они будут использоваться при выборе мастера в
								записях и других разделах.
							</CardDescription>
						</div>
						<Badge variant='secondary'>
							{showcasePhotos.length} из {SHOWCASE_MAX_PHOTOS}
						</Badge>
					</div>
				</CardHeader>
				<CardContent className='flex flex-col gap-4'>
					<input
						ref={showcaseInputRef}
						type='file'
						accept={ACCEPTED_IMAGE_ACCEPT}
						multiple
						className='hidden'
						onChange={event => {
							void handleShowcaseChange(event)
						}}
					/>

					<div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'>
						{showcasePhotos.map(photo => (
							<div
								key={photo.id}
								className='group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted'
							>
								<button
									type='button'
									onClick={() => setPreviewPhoto(photo)}
									className='block size-full cursor-zoom-in'
									aria-label='Открыть фото для витрины'
								>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img
										src={resolveMediaUrl(photo.url) ?? ''}
										alt='Фото мастера для витрины'
										className='size-full object-cover transition-transform duration-300 group-hover:scale-105'
									/>
								</button>
								<Button
									type='button'
									size='icon'
									variant='destructive'
									disabled={isShowcasePending}
									onClick={() =>
										setConfirmTarget({
											kind: 'showcase-photo',
											photo,
										})
									}
									aria-label='Удалить фото с витрины'
									className='absolute top-2 right-2 rounded-full shadow-sm'
								>
									<Trash2Icon
										aria-hidden='true'
										className='size-3.5'
									/>
								</Button>
							</div>
						))}

						{showcasePhotos.length < SHOWCASE_MAX_PHOTOS && (
							<button
								type='button'
								onClick={() =>
									showcaseInputRef.current?.click()
								}
								disabled={isShowcasePending}
								className='flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-warm/50 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-60'
							>
								{isShowcasePending ? (
									<Spinner className='size-5' />
								) : (
									<ImagePlusIcon
										aria-hidden='true'
										className='size-5'
									/>
								)}
								<span>
									{isShowcasePending
										? 'Загружаем...'
										: 'Добавить фото'}
								</span>
							</button>
						)}
					</div>

					<p className='text-xs text-muted-foreground'>
						Каждое фото до 7 МБ (JPEG, PNG, WebP, GIF или AVIF).
						Сервер автоматически сжимает изображения в WebP.
					</p>
					{showcaseError && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{showcaseError}
						</p>
					)}
				</CardContent>
			</Card>

			<Dialog
				open={Boolean(previewPhoto)}
				onOpenChange={open => {
					if (!open) {
						setPreviewPhoto(null)
					}
				}}
			>
				<DialogContent className='sm:max-w-3xl'>
					<DialogHeader>
						<DialogTitle>Фото для витрины</DialogTitle>
						<DialogDescription>
							Предпросмотр фотографии мастера.
						</DialogDescription>
					</DialogHeader>
					{previewPhoto && (
						<div className='overflow-hidden rounded-xl border border-border bg-black/5'>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src={resolveMediaUrl(previewPhoto.url) ?? ''}
								alt='Фото мастера для витрины'
								className='max-h-[70vh] w-full object-contain'
							/>
						</div>
					)}
				</DialogContent>
			</Dialog>

			{confirmTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setConfirmTarget(null)
						}
					}}
					title={
						confirmTarget.kind === 'avatar'
							? 'Удалить фото профиля?'
							: 'Удалить фото с витрины?'
					}
					description={
						confirmTarget.kind === 'avatar'
							? 'Аватар будет удалён. Вместо него появится заглушка с инициалами.'
							: 'Фотография будет удалена из витрины и больше не появится при выборе мастера.'
					}
					confirmLabel='Удалить фото'
					pendingLabel='Удаляем...'
					onConfirm={() => handleConfirmAction(confirmTarget)}
				/>
			)}
		</section>
	)
}
