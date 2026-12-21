import Image from 'next/image'
import Link from 'next/link'

import { cn } from '@/lib/utils'

type LogoProps = {
	className?: string
	onClick?: () => void
}

export function BrandMark({ className }: { className?: string }) {
	return (
		<Image
			src='/brand/beauty-crm-mark.svg'
			alt=''
			width={36}
			height={36}
			unoptimized
			className={cn('size-8 shrink-0', className)}
		/>
	)
}

export function Logo({ className, onClick }: LogoProps) {
	return (
		<Link
			href='/'
			onClick={onClick}
			aria-label='beauty-crm — на главную'
			className={cn(
				'inline-flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
				className,
			)}
		>
			<BrandMark className='lg:size-9' />
			<span className='font-heading text-[1.35rem] leading-none font-bold tracking-[-0.04em] text-foreground'>
				beauty-crm
			</span>
		</Link>
	)
}
