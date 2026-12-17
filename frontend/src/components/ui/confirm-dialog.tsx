'use client'

import { TriangleAlertIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogMedia,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

export type ConfirmDialogProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	title: string
	description: ReactNode
	confirmLabel?: string
	pendingLabel?: string
	cancelLabel?: string
	onConfirm: () => Promise<void> | void
}

export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel = 'Удалить',
	pendingLabel = 'Удаляем...',
	cancelLabel = 'Отмена',
	onConfirm,
}: ConfirmDialogProps) {
	const [isPending, setIsPending] = useState(false)

	async function handleConfirm() {
		if (isPending) {
			return
		}

		setIsPending(true)
		try {
			await onConfirm()
			onOpenChange(false)
		} catch {
			// Ошибку показывает вызывающий компонент, диалог остаётся открытым.
		} finally {
			setIsPending(false)
		}
	}

	return (
		<AlertDialog
			open={open}
			onOpenChange={nextOpen => {
				if (!isPending) {
					onOpenChange(nextOpen)
				}
			}}
		>
			<AlertDialogContent className='sm:max-w-md'>
				<AlertDialogHeader>
					<AlertDialogMedia className='bg-destructive/10 text-destructive'>
						<TriangleAlertIcon aria-hidden='true' />
					</AlertDialogMedia>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<Button
						type='button'
						variant='outline'
						disabled={isPending}
						onClick={() => onOpenChange(false)}
					>
						{cancelLabel}
					</Button>
					<Button
						type='button'
						variant='destructive'
						disabled={isPending}
						onClick={() => {
							void handleConfirm()
						}}
					>
						{isPending && <Spinner className='size-4' />}
						{isPending ? pendingLabel : confirmLabel}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
