import type { Metadata } from 'next'
import Link from 'next/link'

import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = {
	title: 'Вход — beauty-crm',
	description: 'Войдите в личный кабинет beauty-crm.',
}

export default function LoginPage() {
	return (
		<>
			<div className='mb-7 flex flex-col items-center gap-1.5 text-center'>
				<h1 className='font-heading text-2xl font-bold tracking-tight'>
					Добро пожаловать
				</h1>
				<p className='text-sm text-muted-foreground'>Войдите в свой аккаунт</p>
			</div>
			<LoginForm />
			<p className='mt-6 text-center text-sm text-muted-foreground'>
				Нет аккаунта?{' '}
				<Link
					href='/register'
					className='font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline'
				>
					Зарегистрироваться
				</Link>
			</p>
		</>
	)
}
