'use client'

import { ChevronDownIcon, MenuIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { focusRing } from '@/components/landing/shared/focus-ring'
import { Logo } from '@/components/landing/shared/logo'
import { Button } from '@/components/ui/button'
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet'

import { navigation } from './data'
import { ThemeToggle } from './theme-toggle'
import { useHeaderScroll } from './use-header-scroll'

export function LandingHeader() {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
	const isScrolled = useHeaderScroll()

	const closeMobileMenu = () => setMobileMenuOpen(false)

	return (
		<header
			className={`sticky top-0 z-40 w-full border-b transition-[background-color,border-color,box-shadow] duration-300 ${
				isScrolled
					? 'border-border/60 bg-background/70 shadow-sm backdrop-blur-xl backdrop-saturate-150'
					: 'border-transparent bg-background'
			}`}
		>
			<div className='mx-auto flex h-16 w-full max-w-[86rem] items-center justify-between px-5 sm:px-8 lg:grid lg:h-[5.5rem] lg:grid-cols-[1fr_auto_1fr] lg:items-center'>
				<Logo className='justify-self-start' />

				<nav
					aria-label='Основная навигация'
					className='hidden items-center gap-1 lg:flex'
				>
					{navigation.map(item => (
						<a
							key={item.href}
							href={item.href}
							className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[0.9375rem] font-medium text-foreground/80 transition-colors hover:text-foreground ${focusRing}`}
						>
							{item.label}
							{item.hasDropdown && (
								<ChevronDownIcon
									aria-hidden='true'
									className='size-3.5 text-muted-foreground'
								/>
							)}
						</a>
					))}
				</nav>

				<div className='flex items-center gap-2 lg:justify-end lg:gap-5'>
					<ThemeToggle />
					<Link
						href='/login'
						className={`hidden rounded-lg py-2 text-[0.9375rem] font-medium text-foreground/80 transition-colors hover:text-foreground lg:inline ${focusRing}`}
					>
						Войти
					</Link>
					<Link
						href='/register'
						className={`hidden h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-brand transition-colors hover:bg-primary-hover lg:inline-flex ${focusRing}`}
					>
						Попробовать
					</Link>

					<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
						<SheetTrigger
							render={
								<Button
									variant='ghost'
									size='icon-lg'
									aria-label='Открыть меню'
									className='size-11 rounded-xl text-foreground hover:bg-muted lg:hidden'
								/>
							}
						>
							<MenuIcon className='size-6' />
						</SheetTrigger>
						<SheetContent
							side='right'
							showCloseButton={false}
							className='gap-0 border-border bg-background p-0 data-[side=right]:w-[min(22rem,88vw)]'
						>
							<SheetHeader className='flex-row items-center justify-between border-b border-border px-5 py-4'>
								<SheetTitle className='sr-only'>Меню навигации</SheetTitle>
								<SheetDescription className='sr-only'>
									Навигация по лендингу и вход в аккаунт.
								</SheetDescription>
								<Logo onClick={closeMobileMenu} />
								<SheetClose
									render={
										<Button
											variant='ghost'
											size='icon-lg'
											aria-label='Закрыть меню'
											className='size-11 rounded-xl text-foreground hover:bg-muted'
										/>
									}
								>
									<XIcon className='size-5' />
								</SheetClose>
							</SheetHeader>

							<nav
								aria-label='Мобильная навигация'
								className='flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-5'
							>
								{navigation.map(item => (
									<a
										key={item.href}
										href={item.href}
										onClick={closeMobileMenu}
										className={`flex min-h-12 items-center justify-between rounded-xl px-4 text-base font-medium text-foreground transition-colors hover:bg-muted ${focusRing}`}
									>
										{item.label}
										{item.hasDropdown && (
											<ChevronDownIcon
												aria-hidden='true'
												className='size-4 text-muted-foreground'
											/>
										)}
									</a>
								))}
							</nav>

							<div className='flex flex-col gap-3 border-t border-border p-5'>
								<Link
									href='/login'
									onClick={closeMobileMenu}
									className={`inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-card text-sm font-semibold text-foreground transition-colors hover:bg-muted ${focusRing}`}
								>
									Войти
								</Link>
								<Link
									href='/register'
									onClick={closeMobileMenu}
									className={`inline-flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-brand transition-colors hover:bg-primary-hover ${focusRing}`}
								>
									Попробовать
								</Link>
							</div>
						</SheetContent>
					</Sheet>
				</div>
			</div>
		</header>
	)
}
