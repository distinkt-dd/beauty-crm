'use client'

import { cn } from 'cn'

import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from '@/components/ui/avatar'
import { resolveMediaUrl } from '@/lib/profile/media'

export function getUserInitials(
	name: string | null | undefined,
	email?: string | null,
): string {
	const normalizedName = name?.trim() ?? ''
	if (normalizedName) {
		const parts = normalizedName.split(/\s+/).filter(Boolean)
		if (parts.length >= 2) {
			return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
		}
		return parts[0].slice(0, 2).toUpperCase()
	}

	const emailName = email?.split('@')[0]?.trim() ?? ''
	if (emailName) {
		return emailName.slice(0, 2).toUpperCase()
	}

	return '?'
}

export function UserAvatar({
	name,
	email,
	avatarUrl,
	alt,
	className,
	fallbackClassName,
}: {
	name?: string | null
	email?: string | null
	avatarUrl?: string | null
	alt?: string
	className?: string
	fallbackClassName?: string
}) {
	const src = resolveMediaUrl(avatarUrl)
	const label = alt ?? name?.trim() ?? email?.trim() ?? 'Пользователь'

	return (
		<Avatar className={cn('size-9', className)}>
			{src && <AvatarImage src={src} alt={label} />}
			<AvatarFallback
				className={cn(
					'bg-accent font-heading font-semibold text-accent-foreground',
					fallbackClassName,
				)}
			>
				{getUserInitials(name, email)}
			</AvatarFallback>
		</Avatar>
	)
}
