import Link from 'next/link'

import { cn } from '@/lib/utils'

type LogoProps = {
	className?: string
	onClick?: () => void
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
			<svg
				viewBox='0 0 32 32'
				aria-hidden='true'
				className='size-8 shrink-0 text-primary lg:size-9'
			>
				<path
					fill='currentColor'
					d='M14.95 1.94a2.1 2.1 0 0 1 2.1 0l10.83 6.25a2.1 2.1 0 0 1 1.05 1.82v12.5a2.1 2.1 0 0 1-1.05 1.82l-10.83 6.25a2.1 2.1 0 0 1-2.1 0L4.12 24.33a2.1 2.1 0 0 1-1.05-1.82v-12.5a2.1 2.1 0 0 1 1.05-1.82L14.95 1.94Z'
				/>
				<path
					fill='#fff'
					d='M16 7.3c.86 4.95 2.8 6.89 7.75 7.75-4.95.86-6.89 2.8-7.75 7.75-.86-4.95-2.8-6.89-7.75-7.75 4.95-.86 6.89-2.8 7.75-7.75Z'
				/>
			</svg>
			<span className='font-heading text-[1.35rem] leading-none font-bold tracking-[-0.04em] text-foreground'>
				beauty-crm
			</span>
		</Link>
	)
}
