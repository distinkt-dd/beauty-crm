import { ArrowLeftIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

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
			<form className='flex flex-col gap-4'>
				<FieldGroup className='gap-4'>
					<Field>
						<FieldLabel htmlFor='register-name'>Имя</FieldLabel>
						<Input
							id='register-name'
							name='name'
							type='text'
							autoComplete='name'
							placeholder='Ваше имя'
							className='h-11 rounded-lg px-3.5 text-sm'
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor='register-email'>Email</FieldLabel>
						<Input
							id='register-email'
							name='email'
							type='email'
							autoComplete='email'
							placeholder='you@example.com'
							className='h-11 rounded-lg px-3.5 text-sm'
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor='register-phone'>Телефон</FieldLabel>
						<Input
							id='register-phone'
							name='phone'
							type='tel'
							inputMode='tel'
							autoComplete='tel'
							placeholder='+7 (___) ___-__-__'
							className='h-11 rounded-lg px-3.5 text-sm'
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor='register-password'>Пароль</FieldLabel>
						<PasswordInput
							id='register-password'
							name='password'
							autoComplete='new-password'
							placeholder='Минимум 8 символов'
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor='register-password-confirm'>
							Подтвердите пароль
						</FieldLabel>
						<PasswordInput
							id='register-password-confirm'
							name='passwordConfirm'
							autoComplete='new-password'
							placeholder='Повторите пароль'
						/>
					</Field>
				</FieldGroup>
				<Button
					type='submit'
					className='mt-2 h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
				>
					Зарегистрироваться
				</Button>
			</form>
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
