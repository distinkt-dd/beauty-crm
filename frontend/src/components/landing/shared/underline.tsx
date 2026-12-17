import { cn } from '@/lib/utils'

type UnderlineProps = {
	className?: string
}

export function Underline({ className }: UnderlineProps) {
	return (
		<svg
			viewBox='0 0 260 12'
			preserveAspectRatio='none'
			aria-hidden='true'
			className={cn(
				'pointer-events-none absolute overflow-visible text-primary',
				className,
			)}
		>
			<path
				className='landing-underline-path'
				d='M4 8.5C54 3.2 177 1.8 256 6.7'
				fill='none'
				stroke='currentColor'
				strokeWidth='4'
				strokeLinecap='round'
				pathLength='1'
				vectorEffect='non-scaling-stroke'
			/>
		</svg>
	)
}
