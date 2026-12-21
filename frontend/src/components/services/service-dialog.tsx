'use client'

import { ImagePlusIcon, Trash2Icon } from 'lucide-react'
import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type ChangeEvent,
	type FormEvent,
} from 'react'

import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import {
	ACCEPTED_IMAGE_ACCEPT,
	SERVICE_DESCRIPTION_MAX_LENGTH,
	SERVICE_MAX_PHOTOS,
	SERVICE_NAME_MAX_LENGTH,
	getServicesErrorMessage,
	resolveMediaUrl,
	serviceFormSchema,
	servicesApi,
	validateImageFile,
	type Service,
	type ServiceFieldErrors,
} from '@/lib/services'

export function ServiceDialog({
	service,
	onClose,
	onSaved,
}: {
	service: Service | null
	onClose: () => void
	onSaved: (service: Service) => void
}) {
	const [savedService, setSavedService] = useState<Service | null>(service)
	const [name, setName] = useState(service?.name ?? '')
	const [description, setDescription] = useState(service?.description ?? '')
	const [durationMinutes, setDurationMinutes] = useState(String(service?.durationMinutes ?? 30))
	const [price, setPrice] = useState(service ? String(service.price) : '')
	const [selectedFiles, setSelectedFiles] = useState<File[]>([])
	const fileInputRef = useRef<HTMLInputElement>(null)
	const [fieldErrors, setFieldErrors] = useState<ServiceFieldErrors>({})
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [photoError, setPhotoError] = useState<string | null>(null)
	const [isPending, setIsPending] = useState(false)
	const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null)

	const previews = useMemo(
		() => selectedFiles.map(file => URL.createObjectURL(file)),
		[selectedFiles],
	)

	useEffect(() => {
		return () => {
			previews.forEach(url => URL.revokeObjectURL(url))
		}
	}, [previews])

	const existingPhotos = savedService?.photos ?? []
	const totalPhotos = existingPhotos.length + selectedFiles.length
	const remainingSlots = Math.max(0, SERVICE_MAX_PHOTOS - totalPhotos)

	function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
		const files = Array.from(event.target.files ?? [])
		event.target.value = ''
		if (files.length === 0 || isPending) {
			return
		}

		if (remainingSlots <= 0) {
			setPhotoError(
				`Достигнут лимит: не более ${SERVICE_MAX_PHOTOS} фотографий для услуги!`,
			)
			return
		}
		if (files.length > remainingSlots) {
			setPhotoError(
				`Можно добавить ещё ${remainingSlots} фото — лимит ${SERVICE_MAX_PHOTOS} фотографий!`,
			)
			return
		}

		for (const file of files) {
			const validationError = validateImageFile(file)
			if (validationError) {
				setPhotoError(`${file.name}: ${validationError}`)
				return
			}
		}

		setPhotoError(null)
		setSelectedFiles(current => [...current, ...files])
	}

	function removeSelectedFile(index: number) {
		setSelectedFiles(current => current.filter((_, i) => i !== index))
		setPhotoError(null)
	}

	async function handleDeleteExistingPhoto(photoId: string) {
		if (!savedService || isPending || deletingPhotoId) {
			return
		}

		setDeletingPhotoId(photoId)
		setPhotoError(null)
		try {
			const updated = await servicesApi.deletePhoto(
				savedService.id,
				photoId,
			)
			setSavedService(updated)
			onSaved(updated)
			toast.add({
				title: 'Фото удалено',
				description: 'Фотография больше не привязана к услуге.',
				type: 'info',
			})
		} catch (error) {
			setPhotoError(getServicesErrorMessage(error))
		} finally {
			setDeletingPhotoId(null)
		}
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		const parsed = serviceFormSchema.safeParse({ name, description, price, durationMinutes })
		if (!parsed.success) {
			const nextErrors: ServiceFieldErrors = {}
			for (const issue of parsed.error.issues) {
				const field = issue.path[0]
				if (field === 'name' && !nextErrors.name) {
					nextErrors.name = issue.message
				}
				if (field === 'description' && !nextErrors.description) {
					nextErrors.description = issue.message
				}
				if (field === 'durationMinutes' && !nextErrors.durationMinutes) {
					nextErrors.durationMinutes = issue.message
				}
				if (field === 'price' && !nextErrors.price) {
					nextErrors.price = issue.message
				}
			}
			setFieldErrors(nextErrors)
			setErrorMessage(null)
			return
		}

		setFieldErrors({})
		setErrorMessage(null)
		setPhotoError(null)
		setIsPending(true)
		const isNew = !savedService

		try {
			let current = savedService
			if (!current) {
				current = await servicesApi.createService(parsed.data)
				setSavedService(current)
				onSaved(current)
			} else {
				current = await servicesApi.updateService(
					current.id,
					parsed.data,
				)
				setSavedService(current)
				onSaved(current)
			}

			const pendingFiles = selectedFiles
			let photoFailed = false
			for (let index = 0; index < pendingFiles.length; index += 1) {
				try {
					current = await servicesApi.addPhoto(
						current.id,
						pendingFiles[index],
					)
					setSavedService(current)
					onSaved(current)
					setSelectedFiles(pendingFiles.slice(index + 1))
				} catch (error) {
					setSelectedFiles(pendingFiles.slice(index))
					setPhotoError(getServicesErrorMessage(error))
					photoFailed = true
					break
				}
			}

			if (photoFailed) {
				toast.add({
					title: 'Услуга сохранена, но не все фото загружены',
					description:
						'Исправьте ошибку и нажмите «Сохранить» ещё раз, чтобы повторить загрузку.',
					type: 'error',
				})
				return
			}

			setSelectedFiles([])
			toast.add({
				title: isNew ? 'Услуга создана' : 'Услуга обновлена',
				description: 'Изменения сохранены.',
				type: 'success',
			})
			onClose()
		} catch (error) {
			setErrorMessage(getServicesErrorMessage(error))
		} finally {
			setIsPending(false)
		}
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open && !isPending) {
					onClose()
				}
			}}
		>
			<DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-lg'>
				<DialogHeader>
					<DialogTitle>
						{savedService ? 'Редактировать услугу' : 'Новая услуга'}
					</DialogTitle>
					<DialogDescription>
						Укажите название и цену услуги, при необходимости добавьте
						описание и до {SERVICE_MAX_PHOTOS} фотографий.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit} className='flex flex-col gap-4'>
					<FieldGroup className='gap-4'>
						<Field data-invalid={Boolean(fieldErrors.name)}>
							<FieldLabel htmlFor='service-name'>
								Название *
							</FieldLabel>
							<Input
								id='service-name'
								name='name'
								autoComplete='off'
								placeholder='Например, Маникюр с покрытием'
								maxLength={SERVICE_NAME_MAX_LENGTH}
								className='h-10 rounded-lg px-3.5 text-sm'
								value={name}
								onChange={event => {
									setName(event.target.value)
									setFieldErrors(current => ({
										...current,
										name: undefined,
									}))
								}}
								aria-invalid={Boolean(fieldErrors.name) || undefined}
							/>
							<FieldError>{fieldErrors.name}</FieldError>
						</Field>

						<Field data-invalid={Boolean(fieldErrors.description)}>
							<FieldLabel htmlFor='service-description'>
								Описание
							</FieldLabel>
							<Textarea
								id='service-description'
								name='description'
								placeholder='Кратко опишите услугу'
								maxLength={SERVICE_DESCRIPTION_MAX_LENGTH}
								className='min-h-24 rounded-lg px-3.5 text-sm'
								value={description}
								onChange={event => {
									setDescription(event.target.value)
									setFieldErrors(current => ({
										...current,
										description: undefined,
									}))
								}}
								aria-invalid={
									Boolean(fieldErrors.description) || undefined
								}
							/>
							<FieldError>{fieldErrors.description}</FieldError>
						</Field>

						<Field data-invalid={Boolean(fieldErrors.durationMinutes)}>
							<FieldLabel htmlFor='service-duration'>Длительность, мин *</FieldLabel>
							<Input
								id='service-duration'
								name='durationMinutes'
								type='number'
								inputMode='numeric'
								min={1}
								max={720}
								step={1}
								value={durationMinutes}
								onChange={event => {
									setDurationMinutes(event.target.value)
									setFieldErrors(current => ({ ...current, durationMinutes: undefined }))
								}}
								aria-invalid={Boolean(fieldErrors.durationMinutes) || undefined}
							/>
							<FieldError>{fieldErrors.durationMinutes}</FieldError>
						</Field>

						<Field data-invalid={Boolean(fieldErrors.price)}>
							<FieldLabel htmlFor='service-price'>
								Цена, ₽ *
							</FieldLabel>
							<Input
								id='service-price'
								name='price'
								type='number'
								inputMode='numeric'
								min={0}
								step={1}
								placeholder='Например, 2500'
								className='h-10 rounded-lg px-3.5 text-sm'
								value={price}
								onChange={event => {
									setPrice(event.target.value)
									setFieldErrors(current => ({
										...current,
										price: undefined,
									}))
								}}
								aria-invalid={Boolean(fieldErrors.price) || undefined}
							/>
							<FieldError>{fieldErrors.price}</FieldError>
						</Field>

						<div className='flex flex-col gap-2'>
							<div className='flex items-center justify-between gap-2'>
								<span className='text-sm font-medium'>
									Фотографии
								</span>
								<span className='text-xs text-muted-foreground'>
									{totalPhotos} из {SERVICE_MAX_PHOTOS}
								</span>
							</div>
							<p className='text-xs text-muted-foreground'>
								Необязательно. Каждое фото до 7 МБ (JPEG, PNG,
								WebP, GIF или AVIF), сервер сжимает их в WebP.
							</p>
							<input
								ref={fileInputRef}
								type='file'
								accept={ACCEPTED_IMAGE_ACCEPT}
								multiple
								className='hidden'
								onChange={handleFilesChange}
							/>
							<div className='grid grid-cols-3 gap-2'>
								{existingPhotos.map(photo => (
									<div
										key={photo.id}
										className='relative aspect-square overflow-hidden rounded-lg border border-border bg-muted'
									>
										{/* eslint-disable-next-line @next/next/no-img-element */}
										<img
											src={resolveMediaUrl(photo.url) ?? ''}
											alt={savedService?.name ?? 'Фото услуги'}
											className='size-full object-cover'
										/>
										<Button
											type='button'
											size='icon'
											variant='destructive'
											disabled={
												isPending ||
												deletingPhotoId === photo.id
											}
											onClick={() => {
												void handleDeleteExistingPhoto(
													photo.id,
												)
											}}
											aria-label='Удалить фото услуги'
											className='absolute top-1.5 right-1.5 size-7 rounded-full shadow-sm'
										>
											{deletingPhotoId === photo.id ? (
												<Spinner className='size-3.5' />
											) : (
												<Trash2Icon
													aria-hidden='true'
													className='size-3.5'
												/>
											)}
										</Button>
									</div>
								))}

								{selectedFiles.map((file, index) => (
									<div
										key={`${file.name}-${file.size}-${index}`}
										className='relative aspect-square overflow-hidden rounded-lg border border-dashed border-primary/40 bg-muted'
									>
										{/* eslint-disable-next-line @next/next/no-img-element */}
										<img
											src={previews[index] ?? ''}
											alt={file.name}
											className='size-full object-cover'
										/>
										<Button
											type='button'
											size='icon'
											variant='destructive'
											disabled={isPending}
											onClick={() => removeSelectedFile(index)}
											aria-label='Убрать выбранное фото'
											className='absolute top-1.5 right-1.5 size-7 rounded-full shadow-sm'
										>
											<Trash2Icon
												aria-hidden='true'
												className='size-3.5'
											/>
										</Button>
										<span className='absolute bottom-1.5 left-1.5 rounded bg-background/85 px-1.5 py-0.5 text-[0.625rem] font-medium text-foreground'>
											Новое
										</span>
									</div>
								))}

								{totalPhotos < SERVICE_MAX_PHOTOS && (
									<button
										type='button'
										onClick={() =>
											fileInputRef.current?.click()
										}
										disabled={isPending}
										className='flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-surface-warm/50 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-60'
									>
										{isPending ? (
											<Spinner className='size-4' />
										) : (
											<ImagePlusIcon
												aria-hidden='true'
												className='size-4'
											/>
										)}
										<span>Добавить фото</span>
									</button>
								)}
							</div>
							{photoError && (
								<p
									role='alert'
									className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive'
								>
									{photoError}
								</p>
							)}
						</div>
					</FieldGroup>

					{errorMessage && (
						<p
							role='alert'
							className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
						>
							{errorMessage}
						</p>
					)}

					<DialogFooter>
						<Button
							type='button'
							variant='outline'
							disabled={isPending}
							onClick={onClose}
						>
							Отмена
						</Button>
						<Button
							type='submit'
							disabled={isPending}
							className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
						>
							{isPending
								? 'Сохраняем...'
								: savedService
									? 'Сохранить'
									: 'Создать услугу'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
