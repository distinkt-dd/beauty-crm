'use client'

import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState } from 'react'

import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type PasswordInputProps = React.ComponentProps<typeof Input>

export function PasswordInput({ className, ...props }: PasswordInputProps) {
	const [visible, setVisible] = useState(false)

	return (
		<div className='relative'>
			<Input
				type={visible ? 'text' : 'password'}
				className={cn('h-11 rounded-lg px-3.5 pr-11 text-sm', className)}
				{...props}
			/>
			<button
				type='button'
				onClick={() => setVisible(value => !value)}
				aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
				className='absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
			>
				{visible ? (
					<EyeOffIcon className='size-4' />
				) : (
					<EyeIcon className='size-4' />
				)}
			</button>
		</div>
	)
}
