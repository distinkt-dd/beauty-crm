'use client'

import { MoonIcon, SunIcon } from 'lucide-react'

import { focusRing } from '@/components/landing/shared/focus-ring'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { themeOptions } from './data'
import { useTheme } from './use-theme'

export function ThemeToggle() {
	const { theme, changeTheme } = useTheme()

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<button
						type='button'
						aria-label='Выбрать тему'
						className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-muted dark:border-input dark:bg-transparent dark:hover:bg-muted/50 ${focusRing}`}
					/>
				}
			>
				<SunIcon aria-hidden='true' className='size-5 dark:hidden' />
				<MoonIcon aria-hidden='true' className='hidden size-5 dark:block' />
			</DropdownMenuTrigger>
			<DropdownMenuContent align='end' sideOffset={8} className='w-44'>
				<DropdownMenuRadioGroup value={theme} onValueChange={changeTheme}>
					{themeOptions.map(option => (
						<DropdownMenuRadioItem key={option.value} value={option.value}>
							<option.icon aria-hidden='true' />
							{option.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
