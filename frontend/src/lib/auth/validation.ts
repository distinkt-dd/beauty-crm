const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_ALLOWED_CHARS = /^\+?[\d\s()-]+$/
const PHONE_FORMAT = /^\+7\d{10}$/

export const EMAIL_MAX_LENGTH = 64
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 32

export function normalizeEmail(value: string): string {
	return value.trim().toLowerCase()
}

export function normalizePhone(value: string): string {
	const trimmed = value.trim()
	if (!PHONE_ALLOWED_CHARS.test(trimmed)) {
		return trimmed
	}

	let digits = trimmed.replace(/\D/g, '')
	if (digits.length === 11 && digits.startsWith('8')) {
		digits = `7${digits.slice(1)}`
	} else if (digits.length === 10) {
		digits = `7${digits}`
	}

	return `+${digits}`
}

export function getEmailError(value: unknown): string | null {
	if (typeof value !== 'string') {
		return 'Email должен быть строкой!'
	}

	const email = normalizeEmail(value)
	if (!email) {
		return 'Email обязателен для заполнения!'
	}
	if (!EMAIL_PATTERN.test(email)) {
		return 'Email должен быть валидным email адресом!'
	}
	if (email.length > EMAIL_MAX_LENGTH) {
		return 'Email не может быть больше 64 символов!'
	}

	return null
}

export function getPhoneError(value: unknown): string | null {
	if (typeof value !== 'string') {
		return 'Телефон должен быть строкой!'
	}

	if (!PHONE_FORMAT.test(normalizePhone(value))) {
		return 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!'
	}

	return null
}

export function getPasswordError(value: unknown): string | null {
	if (typeof value !== 'string') {
		return 'Пароль должен быть строкой!'
	}
	if (value.length < PASSWORD_MIN_LENGTH) {
		return 'Минимальная длина пароля - 8 символов!'
	}
	if (value.length > PASSWORD_MAX_LENGTH) {
		return 'Максимальная длина пароля - 32 символа!'
	}

	return null
}

export function getPasswordConfirmError(
	password: string,
	confirm: unknown,
): string | null {
	if (typeof confirm !== 'string' || !confirm) {
		return 'Подтвердите пароль!'
	}
	if (password !== confirm) {
		return 'Пароли не совпадают!'
	}

	return null
}
