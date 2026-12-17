'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { initialAuthFormState, loginAction } from '@/lib/auth'
import { resolvePostAuthRedirect } from '@/lib/auth/routes'

export function LoginForm() {
	const router = useRouter()
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [remember, setRemember] = useState(false)
	const [state, setState] = useState(initialAuthFormState)
	const [isPending, setIsPending] = useState(false)

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isPending) {
			return
		}

		setIsPending(true)
		try {
			const result = await loginAction(
				initialAuthFormState,
				new FormData(event.currentTarget),
			)
			if (result.status === 'success') {
				setEmail('')
				setPassword('')
				setRemember(false)
				setState(initialAuthFormState)
				const nextPath = new URLSearchParams(window.location.search).get(
					'next',
				)
				router.replace(resolvePostAuthRedirect(nextPath))
				return
			}
			setState(result)
		} finally {
			setIsPending(false)
		}
	}

	return (
		<form onSubmit={handleSubmit} className='flex flex-col gap-5'>
			<FieldGroup className='gap-4'>
				<Field data-invalid={Boolean(state.fieldErrors.email)}>
					<FieldLabel htmlFor='login-email'>Email</FieldLabel>
					<Input
						id='login-email'
						name='email'
						type='email'
						autoComplete='email'
						placeholder='you@example.com'
						className='h-11 rounded-lg px-3.5 text-sm'
						value={email}
						onChange={event => setEmail(event.target.value)}
						aria-invalid={Boolean(state.fieldErrors.email) || undefined}
						aria-describedby={
							state.fieldErrors.email ? 'login-email-error' : undefined
						}
					/>
					<FieldError id='login-email-error'>
						{state.fieldErrors.email}
					</FieldError>
				</Field>
				<Field data-invalid={Boolean(state.fieldErrors.password)}>
					<FieldLabel htmlFor='login-password'>Пароль</FieldLabel>
					<PasswordInput
						id='login-password'
						name='password'
						autoComplete='current-password'
						placeholder='Введите пароль'
						value={password}
						onChange={event => setPassword(event.target.value)}
						aria-invalid={Boolean(state.fieldErrors.password) || undefined}
						aria-describedby={
							state.fieldErrors.password ? 'login-password-error' : undefined
						}
					/>
					<FieldError id='login-password-error'>
						{state.fieldErrors.password}
					</FieldError>
				</Field>
			</FieldGroup>
			<div className='flex items-center justify-between gap-3'>
				<Field orientation='horizontal' className='w-auto'>
					<Checkbox
						id='login-remember'
						name='remember'
						checked={remember}
						onCheckedChange={checked => setRemember(checked)}
					/>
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
				className='h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-brand hover:bg-primary-hover'
			>
				{isPending ? 'Входим...' : 'Войти'}
			</Button>
		</form>
	)
}
