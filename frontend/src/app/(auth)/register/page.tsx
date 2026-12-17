import type { Metadata } from 'next'
import Link from 'next/link'

import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
	title: 'Регистрация — beauty-crm',
	description: 'Создайте аккаунт beauty-crm и начните развивать свой салон.',
}

export default function RegisterPage() {
	return (
		<>
			<div className='mb-7 flex flex-col items-center gap-1.5 text-center'>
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
		</>
	)
}
