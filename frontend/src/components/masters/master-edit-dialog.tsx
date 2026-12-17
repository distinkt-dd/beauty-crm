'use client'

import { useState, type FormEvent } from 'react'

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
import { toast } from '@/components/ui/toast'
import {
	getSalonsErrorMessage,
	salonsApi,
	updateMasterSchema,
	type SalonMaster,
} from '@/lib/salons'

type MasterFieldErrors = {
	name?: string
	phone?: string
}

export function MasterEditDialog({
	master,
	onClose,
	onUpdated,
}: {
	master: SalonMaster
	onClose: () => void
	onUpdated: (master: SalonMaster) => void
}) {
	const [name, setName] = useState(master.user.name ?? '')
	const [phone, setPhone] = useState(master.user.phone)
	const [fieldErrors, setFieldErrors] = useState<MasterFieldErrors>({})
	const [errorMessage, setErrorMessage] = useState<string | null>(null)
	const [isPending, setIsPending] = useState(false)

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		const parsed = updateMasterSchema.safeParse({ name, phone })
		if (!parsed.success) {
			const nextErrors: MasterFieldErrors = {}
			for (const issue of parsed.error.issues) {
				const field = issue.path[0]
				if (field === 'name' && !nextErrors.name) {
					nextErrors.name = issue.message
				}
				if (field === 'phone' && !nextErrors.phone) {
					nextErrors.phone = issue.message
				}
			}
			setFieldErrors(nextErrors)
			setErrorMessage(null)
			return
		}

		setFieldErrors({})
		setErrorMessage(null)
		setIsPending(true)
		try {
			const updated = await salonsApi.updateMaster(master.id, parsed.data)
			toast.add({
				title: 'Данные мастера обновлены',
				description: 'Изменения сохранены.',
				type: 'success',
			})
			onUpdated(updated)
		} catch (error) {
			setErrorMessage(getSalonsErrorMessage(error))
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
			<DialogContent className='sm:max-w-md'>
				<DialogHeader>
					<DialogTitle>Редактировать мастера</DialogTitle>
					<DialogDescription>
						Измените имя или телефон мастера. Email{' '}
						<span className='font-medium text-foreground'>
							{master.user.email}
						</span>{' '}
						изменить нельзя.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit} className='flex flex-col gap-4'>
					<FieldGroup className='gap-4'>
						<Field data-invalid={Boolean(fieldErrors.name)}>
							<FieldLabel htmlFor='master-edit-name'>Имя</FieldLabel>
							<Input
								id='master-edit-name'
								name='name'
								autoComplete='off'
								placeholder='Например, Анна'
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
						<Field data-invalid={Boolean(fieldErrors.phone)}>
							<FieldLabel htmlFor='master-edit-phone'>
								Телефон
							</FieldLabel>
							<Input
								id='master-edit-phone'
								name='phone'
								type='tel'
								autoComplete='off'
								placeholder='+7 999 123-45-67'
								className='h-10 rounded-lg px-3.5 text-sm'
								value={phone}
								onChange={event => {
									setPhone(event.target.value)
									setFieldErrors(current => ({
										...current,
										phone: undefined,
									}))
								}}
								aria-invalid={Boolean(fieldErrors.phone) || undefined}
							/>
							<FieldError>{fieldErrors.phone}</FieldError>
						</Field>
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
							{isPending ? 'Сохраняем...' : 'Сохранить'}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
