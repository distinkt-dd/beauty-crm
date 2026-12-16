import type { Metadata } from 'next'
import Link from 'next/link'

import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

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
				<p className='text-sm text-muted-foreground'>
					Войдите в свой аккаунт
				</p>
			</div>
			<form className='flex flex-col gap-5'>
				<FieldGroup className='gap-4'>
					<Field>
						<FieldLabel htmlFor='login-email'>Email</FieldLabel>
						<Input
							id='login-email'
							name='email'
							type='email'
							autoComplete='email'
							placeholder='you@example.com'
							className='h-11 rounded-lg px-3.5 text-sm'
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor='login-password'>Пароль</FieldLabel>
						<PasswordInput
							id='login-password'
							name='password'
							autoComplete='current-password'
							placeholder='Введите пароль'
						/>
					</Field>
				</FieldGroup>
				<div className='flex items-center justify-between gap-3'>
					<Field orientation='horizontal' className='w-auto'>
						<Checkbox id='login-remember' name='remember' />
						<FieldLabel
							htmlFor='login-remember'
							className='font-normal text-foreground/80'
						>
							Запомнить меня
						</FieldLabel>
					</Field>
					<Link
						href='#'
						className='text-sm font-medium text-primary underline-offset-4 hover:text-primary-hover hover:underline'
					>
						Забыли пароль?
					</Link>
				</div>
				<Button
					type='submit'
					className='h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
				>
					Войти
				</Button>
			</form>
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
