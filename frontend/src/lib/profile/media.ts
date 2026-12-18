export const MEDIA_MAX_FILE_SIZE_BYTES = 7 * 1024 * 1024
export const SHOWCASE_MAX_PHOTOS = 13
export const ACCEPTED_IMAGE_MIME_TYPES = [
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/gif',
	'image/avif',
] as const
export const ACCEPTED_IMAGE_ACCEPT = ACCEPTED_IMAGE_MIME_TYPES.join(',')

const acceptedImageMimeTypes = new Set<string>(ACCEPTED_IMAGE_MIME_TYPES)

export function validateImageFile(file: File): string | null {
	if (!acceptedImageMimeTypes.has(file.type)) {
		return 'Поддерживаются только изображения JPEG, PNG, WebP, GIF или AVIF!'
	}
	if (file.size === 0) {
		return 'Файл изображения пустой!'
	}
	if (file.size > MEDIA_MAX_FILE_SIZE_BYTES) {
		return 'Размер файла не должен превышать 7 МБ!'
	}
	return null
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
	if (!url) {
		return null
	}
	if (/^https?:\/\//i.test(url)) {
		return url
	}

	const baseUrl = (
		process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
	).replace(/\/+$/, '')
	return `${baseUrl}${url.startsWith('/') ? url : `/${url}`}`
}
