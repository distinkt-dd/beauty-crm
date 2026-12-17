import { ArrowLeftIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
	title: 'Регистрация — beauty-crm',
	description: 'Создайте аккаунт beauty-crm и начните развивать свой салон.',
}

export default function RegisterPage() {
	return (
		<div className='relative'>
			<Link
				href='/login'
				aria-label='Назад ко входу'
				className='absolute -top-1 -left-1 inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
			>
				<ArrowLeftIcon className='size-4' />
			</Link>
			<div className='mb-7 flex flex-col items-center gap-1.5 px-8 text-center'>
				<h1 className='font-heading text-2xl font-bold tracking-tight'>
					Создание аккаунта
				</h1>
				<p className='text-sm text-muted-foreground'>
					Заполните данные для регистрации
				</p>
			</div>
			<RegisterForm />
			<p className='mt-6 text-center text-sm text-muted-foreground'>
				Уже есть аккаунт?{' '}
				<Link
					href='/login'
					className='font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline'
				>
					Войти
				</Link>
			</p>
		</div>
	)
}
