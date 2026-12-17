'use client'

import {
	BarChart3Icon,
	CalendarIcon,
	LayoutDashboardIcon,
	ScissorsIcon,
	SparklesIcon,
	UsersIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { ThemeToggle } from '@/components/landing/header/theme-toggle'
import { focusRing } from '@/components/landing/shared/focus-ring'
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarRail,
	SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'

const navigation = [
	{ href: '/dashboard', label: 'Обзор', icon: LayoutDashboardIcon },
	{ href: '/dashboard/bookings', label: 'Записи', icon: CalendarIcon },
	{ href: '/dashboard/clients', label: 'Клиенты', icon: UsersIcon },
	{ href: '/dashboard/services', label: 'Услуги', icon: ScissorsIcon },
	{ href: '/dashboard/analytics', label: 'Аналитика', icon: BarChart3Icon },
]

export function DashboardShell({ children }: { children: ReactNode }) {
	const pathname = usePathname()

	return (
		<TooltipProvider delay={200}>
			<SidebarProvider>
				<Sidebar collapsible='icon'>
					<SidebarHeader className='border-b border-sidebar-border p-3'>
						<Link
							href='/dashboard'
							className={`flex items-center gap-2.5 rounded-lg px-1 py-1 ${focusRing}`}
						>
							<span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-brand'>
								<SparklesIcon aria-hidden='true' className='size-4' />
							</span>
							<span className='truncate font-heading text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden'>
								beauty-crm
							</span>
						</Link>
					</SidebarHeader>
					<SidebarContent>
						<SidebarGroup>
							<SidebarGroupLabel>Кабинет</SidebarGroupLabel>
							<SidebarGroupContent>
								<SidebarMenu className='gap-1'>
									{navigation.map(item => {
										const isActive =
											item.href === '/dashboard'
												? pathname === item.href
												: pathname.startsWith(item.href)

										return (
											<SidebarMenuItem key={item.href}>
												<SidebarMenuButton
													isActive={isActive}
													tooltip={item.label}
													render={<Link href={item.href} />}
													className='h-10 rounded-lg px-3'
												>
													<item.icon aria-hidden='true' />
													<span>{item.label}</span>
												</SidebarMenuButton>
											</SidebarMenuItem>
										)
									})}
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
					</SidebarContent>
					<SidebarRail />
				</Sidebar>
				<SidebarInset>
					<header className='sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-6'>
						<div className='flex items-center gap-2'>
							<SidebarTrigger className='-ml-1 size-9 rounded-lg' />
							<span className='text-sm font-medium text-muted-foreground'>
								Личный кабинет
							</span>
						</div>
						<ThemeToggle />
					</header>
					<div className='flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8'>
						{children}
					</div>
				</SidebarInset>
			</SidebarProvider>
		</TooltipProvider>
	)
}
