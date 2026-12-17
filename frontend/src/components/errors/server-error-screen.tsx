'use client'

import { ArrowLeftIcon, RotateCwIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'

import {
	StatusScreen,
	statusActionPrimary,
	statusActionSecondary,
} from '@/components/errors/status-screen'
import { Underline } from '@/components/landing/shared/underline'

function getErrorDigest(error: unknown): string | null {
	if (typeof error !== 'object' || error === null || !('digest' in error)) {
		return null
	}

	const digest = (error as { digest?: unknown }).digest
	return typeof digest === 'string' && digest.length > 0 ? digest : null
}

type ServerErrorScreenProps = {
	error: unknown
	retry: () => void
}

export function ServerErrorScreen({ error, retry }: ServerErrorScreenProps) {
	useEffect(() => {
		console.error(error)
	}, [error])

	const digest = getErrorDigest(error)

	return (
		<StatusScreen
			code='500'
			badge='Ошибка 500'
			title={
				<>
					Что-то{' '}
					<span className='relative inline-block'>
						пошло не так
						<Underline className='-bottom-1.5 left-0 h-2.5 w-full' />
					</span>
				</>
			}
			description='На сервере произошла ошибка. Мы уже разбираемся — попробуйте повторить действие или вернуться на главную.'
			actions={
				<>
					<button
						type='button'
						onClick={() => retry()}
						className={statusActionPrimary}
					>
						<RotateCwIcon aria-hidden='true' className='size-4' />
						Попробовать снова
					</button>
					<Link href='/' className={statusActionSecondary}>
						<ArrowLeftIcon aria-hidden='true' className='size-4' />
						На главную
					</Link>
				</>
			}
			meta={digest ? `Код ошибки: ${digest}` : undefined}
		/>
	)
}
