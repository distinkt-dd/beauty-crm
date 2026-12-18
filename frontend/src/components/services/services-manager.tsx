'use client'

import { PencilIcon, PlusIcon, ScissorsIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ServiceDialog } from '@/components/services/service-dialog'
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
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import {
	getServicesErrorMessage,
	resolveMediaUrl,
	servicesApi,
	type Service,
} from '@/lib/services'

const priceFormatter = new Intl.NumberFormat('ru-RU')

function formatPrice(price: number): string {
	return `${priceFormatter.format(price)} ₽`
}

export function ServicesManager() {
	const [services, setServices] = useState<Service[]>([])
	const [loading, setLoading] = useState(true)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [dialogTarget, setDialogTarget] = useState<{
		service: Service | null
	} | null>(null)
	const [confirmTarget, setConfirmTarget] = useState<Service | null>(null)

	useEffect(() => {
		let cancelled = false

		async function loadServices() {
			try {
				const loadedServices = await servicesApi.getServices()
				if (cancelled) {
					return
				}
				setServices(loadedServices)
				setErrorMessage(null)
			} catch (error) {
				if (!cancelled) {
					setErrorMessage(getServicesErrorMessage(error))
				}
			} finally {
				if (!cancelled) {
					setLoading(false)
				}
			}
		}

		void loadServices()

		return () => {
			cancelled = true
		}
	}, [])

	function handleSaved(updated: Service) {
		setServices(current => {
			const exists = current.some(service => service.id === updated.id)
			return exists
				? current.map(service =>
						service.id === updated.id ? updated : service,
					)
				: [...current, updated]
		})
	}

	async function handleDelete(service: Service) {
		setErrorMessage(null)
		try {
			await servicesApi.deleteService(service.id)
			setServices(current =>
				current.filter(item => item.id !== service.id),
			)
			toast.add({
				title: 'Услуга удалена',
				description: `Услуга «${service.name}» больше не доступна.`,
				type: 'info',
			})
		} catch (error) {
			const message = getServicesErrorMessage(error)
			setErrorMessage(message)
			toast.add({
				title: 'Не удалось удалить услугу',
				description: message,
				type: 'error',
			})
			throw error
		}
	}

	return (
		<section className='flex flex-col gap-6'>
			<div className='flex flex-wrap items-start justify-between gap-4'>
				<div className='flex flex-col gap-1.5'>
					<h1 className='font-heading text-2xl font-semibold tracking-tight'>
						Услуги
					</h1>
					<p className='text-sm text-muted-foreground'>
						Управляйте услугами салона: названиями, описаниями,
						ценами и фотографиями.
					</p>
				</div>
				<Button
					type='button'
					disabled={loading}
					onClick={() => setDialogTarget({ service: null })}
					className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
				>
					<PlusIcon aria-hidden='true' className='size-4' />
					Добавить услугу
				</Button>
			</div>

			{errorMessage && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{errorMessage}
				</p>
			)}

			{loading ? (
				<div className='flex items-center justify-center py-16'>
					<Spinner className='size-5 text-muted-foreground' />
				</div>
			) : services.length === 0 ? (
				<div className='flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-4 py-12 text-center'>
					<span className='flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground'>
						<ScissorsIcon aria-hidden='true' className='size-5' />
					</span>
					<div className='flex flex-col gap-1'>
						<p className='text-sm font-medium'>Услуг пока нет</p>
						<p className='text-xs text-muted-foreground'>
							Добавьте первую услугу, чтобы начать принимать
							записи.
						</p>
					</div>
					<Button
						type='button'
						onClick={() => setDialogTarget({ service: null })}
						className='h-9 rounded-lg'
					>
						<PlusIcon aria-hidden='true' className='size-4' />
						Добавить услугу
					</Button>
				</div>
			) : (
				<div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
					{services.map(service => (
						<Card
							key={service.id}
							className='flex flex-col overflow-hidden'
						>
							<div className='relative aspect-[4/3] w-full overflow-hidden bg-muted'>
								{service.photos[0] ? (
									<>
										{/* eslint-disable-next-line @next/next/no-img-element */}
										<img
											src={
												resolveMediaUrl(
													service.photos[0].url,
												) ?? ''
											}
											alt={service.name}
											className='size-full object-cover'
										/>
										{service.photos.length > 1 && (
											<span className='absolute right-2 bottom-2 rounded-full bg-background/85 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur-sm'>
												{service.photos.length} фото
											</span>
										)}
									</>
								) : (
									<div className='flex size-full items-center justify-center text-muted-foreground'>
										<ScissorsIcon
											aria-hidden='true'
											className='size-8'
										/>
									</div>
								)}
							</div>
							<CardHeader className='flex-1'>
								<div className='flex items-start justify-between gap-3'>
									<CardTitle className='text-base leading-snug'>
										{service.name}
									</CardTitle>
									<Badge
										variant='secondary'
										className='shrink-0 text-sm font-semibold'
									>
										{formatPrice(service.price)}
									</Badge>
								</div>
								{service.description && (
									<CardDescription className='whitespace-pre-line'>
										{service.description}
									</CardDescription>
								)}
							</CardHeader>
							<CardContent className='flex items-center justify-end gap-1.5'>
								<Button
									type='button'
									size='sm'
									variant='outline'
									onClick={() =>
										setDialogTarget({ service })
									}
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
									onClick={() => setConfirmTarget(service)}
									className='rounded-lg'
								>
									<Trash2Icon
										aria-hidden='true'
										className='size-3.5'
									/>
									Удалить
								</Button>
							</CardContent>
						</Card>
					))}
				</div>
			)}

			{dialogTarget && (
				<ServiceDialog
					service={dialogTarget.service}
					onClose={() => setDialogTarget(null)}
					onSaved={handleSaved}
				/>
			)}

			{confirmTarget && (
				<ConfirmDialog
					open
					onOpenChange={open => {
						if (!open) {
							setConfirmTarget(null)
						}
					}}
					title='Удалить услугу?'
					description={`Услуга «${confirmTarget.name}» и все её фотографии будут удалены.`}
					confirmLabel='Удалить услугу'
					pendingLabel='Удаляем...'
					onConfirm={() => handleDelete(confirmTarget)}
				/>
			)}
		</section>
	)
}
