'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { initialAuthFormState, registerAction } from '@/lib/auth'
import { buildLoginPath, resolvePostAuthRedirect } from '@/lib/auth/routes'

export function RegisterForm() {
	const router = useRouter()
	const [email, setEmail] = useState('')
	const [phone, setPhone] = useState('')
	const [password, setPassword] = useState('')
	const [passwordConfirm, setPasswordConfirm] = useState('')
	const [state, setState] = useState(initialAuthFormState)
	const [isPending, setIsPending] = useState(false)

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		setIsPending(true)
		try {
			const result = await registerAction(
				initialAuthFormState,
				new FormData(event.currentTarget),
			)
			if (result.status === 'success') {
				setEmail('')
				setPhone('')
				setPassword('')
				setPasswordConfirm('')
				setState(initialAuthFormState)
				toast.add({
					title: 'Регистрация успешна',
					description: result.message ?? 'Аккаунт создан. Войдите в аккаунт.',
					type: 'success',
				})
				const nextPath = new URLSearchParams(window.location.search).get(
					'next',
				)
				router.replace(
					nextPath
						? buildLoginPath(resolvePostAuthRedirect(nextPath))
						: '/login',
				)
				return
			}
			setState(result)
		} finally {
			setIsPending(false)
		}
	}

	return (
		<form onSubmit={handleSubmit} className='flex flex-col gap-4'>
			<FieldGroup className='gap-4'>
				<Field data-invalid={Boolean(state.fieldErrors.email)}>
					<FieldLabel htmlFor='register-email'>Email</FieldLabel>
					<Input
						id='register-email'
						name='email'
						type='email'
						autoComplete='email'
						placeholder='you@example.com'
						className='h-11 rounded-lg px-3.5 text-sm'
						value={email}
						onChange={event => setEmail(event.target.value)}
						aria-invalid={Boolean(state.fieldErrors.email) || undefined}
						aria-describedby={
							state.fieldErrors.email ? 'register-email-error' : undefined
						}
					/>
					<FieldError id='register-email-error'>
						{state.fieldErrors.email}
					</FieldError>
				</Field>
				<Field data-invalid={Boolean(state.fieldErrors.phone)}>
					<FieldLabel htmlFor='register-phone'>Телефон</FieldLabel>
					<Input
						id='register-phone'
						name='phone'
						type='tel'
						inputMode='tel'
						autoComplete='tel'
						placeholder='+7 (___) ___-__-__'
						className='h-11 rounded-lg px-3.5 text-sm'
						value={phone}
						onChange={event => setPhone(event.target.value)}
						aria-invalid={Boolean(state.fieldErrors.phone) || undefined}
						aria-describedby={
							state.fieldErrors.phone ? 'register-phone-error' : undefined
						}
					/>
					<FieldError id='register-phone-error'>
						{state.fieldErrors.phone}
					</FieldError>
				</Field>
				<Field data-invalid={Boolean(state.fieldErrors.password)}>
					<FieldLabel htmlFor='register-password'>Пароль</FieldLabel>
					<PasswordInput
						id='register-password'
						name='password'
						autoComplete='new-password'
						placeholder='Минимум 8 символов'
						value={password}
						onChange={event => setPassword(event.target.value)}
						aria-invalid={Boolean(state.fieldErrors.password) || undefined}
						aria-describedby={
							state.fieldErrors.password
								? 'register-password-error'
								: undefined
						}
					/>
					<FieldError id='register-password-error'>
						{state.fieldErrors.password}
					</FieldError>
				</Field>
				<Field data-invalid={Boolean(state.fieldErrors.passwordConfirm)}>
					<FieldLabel htmlFor='register-password-confirm'>
						Подтвердите пароль
					</FieldLabel>
					<PasswordInput
						id='register-password-confirm'
						name='passwordConfirm'
						autoComplete='new-password'
						placeholder='Повторите пароль'
						value={passwordConfirm}
						onChange={event => setPasswordConfirm(event.target.value)}
						aria-invalid={
							Boolean(state.fieldErrors.passwordConfirm) || undefined
						}
						aria-describedby={
							state.fieldErrors.passwordConfirm
								? 'register-password-confirm-error'
								: undefined
						}
					/>
					<FieldError id='register-password-confirm-error'>
						{state.fieldErrors.passwordConfirm}
					</FieldError>
				</Field>
			</FieldGroup>
			{state.status === 'error' && state.message && (
				<p
					role='alert'
					className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive'
				>
					{state.message}
				</p>
			)}
			<Button
				type='submit'
				disabled={isPending}
				className='mt-2 h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
			>
				{isPending ? 'Регистрируем...' : 'Зарегистрироваться'}
			</Button>
		</form>
	)
}
