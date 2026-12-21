'use client'

import { CheckIcon, CopyIcon, ExternalLinkIcon, QrCodeIcon } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useRef, useState, useSyncExternalStore } from 'react'

import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'

export function PublicBookingLinkCard({
	salonName,
	salonSlug,
}: {
	salonName: string
	salonSlug: string
}) {
	const origin = useSyncExternalStore(
		() => () => {},
		() => window.location.origin,
		() => '',
	)
	const url = origin
		? `${origin}/booking/${encodeURIComponent(salonSlug)}`
		: ''
	const [copied, setCopied] = useState(false)
	const inputRef = useRef<HTMLInputElement>(null)

	async function handleCopy() {
		if (!url) {
			return
		}
		try {
			await navigator.clipboard.writeText(url)
			setCopied(true)
			toast.add({
				title: 'Ссылка скопирована',
				description: 'Отправьте её клиентам для онлайн-записи.',
				type: 'success',
			})
			window.setTimeout(() => setCopied(false), 2000)
		} catch {
			inputRef.current?.focus()
			inputRef.current?.select()
			toast.add({
				title: 'Не удалось скопировать автоматически',
				description: 'Ссылка выделена — скопируйте её вручную.',
				type: 'info',
			})
		}
	}

	return (
		<Card className='bg-card/90 shadow-card'>
			<CardHeader>
				<CardTitle className='flex items-center gap-2'>
					<QrCodeIcon
						aria-hidden='true'
						className='size-4 text-primary'
					/>
					Публичная онлайн-запись
				</CardTitle>
				<CardDescription>
					Ссылка и QR-код для записи клиентов в салон «{salonName}».
					Поделитесь ими с клиентами — записи попадут в этот салон.
				</CardDescription>
			</CardHeader>
			<CardContent className='flex flex-col gap-5 sm:flex-row sm:items-center'>
				<div className='flex size-40 shrink-0 items-center justify-center self-center rounded-2xl border border-border bg-white p-2 shadow-sm sm:self-auto'>
					{url ? (
						<QRCodeSVG
							value={url}
							size={144}
							bgColor='#ffffff'
							fgColor='#171717'
							level='M'
							marginSize={2}
						/>
					) : (
						<div className='size-36 animate-pulse rounded-lg bg-muted' />
					)}
				</div>
				<div className='flex min-w-0 flex-1 flex-col gap-3'>
					<div className='flex min-w-0 flex-col gap-1.5'>
						<label
							htmlFor='public-booking-link'
							className='text-sm font-medium'
						>
							Ссылка для клиентов
						</label>
						<Input
							id='public-booking-link'
							ref={inputRef}
							readOnly
							value={url}
							onFocus={event => event.currentTarget.select()}
							placeholder='Загружаем ссылку...'
							className='h-10 rounded-lg px-3.5 text-sm'
						/>
					</div>
					<div className='flex flex-wrap items-center gap-2'>
						<Button
							type='button'
							onClick={handleCopy}
							disabled={!url}
							className='h-10 rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
						>
							{copied ? (
								<CheckIcon
									aria-hidden='true'
									className='size-4'
								/>
							) : (
								<CopyIcon
									aria-hidden='true'
									className='size-4'
								/>
							)}
							{copied ? 'Скопировано' : 'Скопировать ссылку'}
						</Button>
						<Button
							variant='outline'
							nativeButton={false}
							disabled={!url}
							render={
								<a
									href={url || '#'}
									target='_blank'
									rel='noreferrer'
								/>
							}
							className='h-10 rounded-lg'
						>
							<ExternalLinkIcon
								aria-hidden='true'
								className='size-4'
							/>
							Открыть страницу
						</Button>
					</div>
					<p className='text-xs leading-relaxed text-muted-foreground'>
						Клиент сможет выбрать услугу, мастера и свободное
						время, а также перенести или отменить свою запись.
					</p>
				</div>
			</CardContent>
		</Card>
	)
}
