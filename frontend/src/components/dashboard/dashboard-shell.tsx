'use client'

import {
	BarChart3Icon,
	BlocksIcon,
	CalendarIcon,
	LayoutDashboardIcon,
	ScissorsIcon,
	SparklesIcon,
	UserRoundIcon,
	UsersIcon,
	type LucideIcon,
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
import { Toaster } from '@/components/ui/toast'
import { TooltipProvider } from '@/components/ui/tooltip'
import { UserAvatar } from '@/components/ui/user-avatar'
import { BookingsProvider } from '@/lib/bookings'
import { ModulesProvider, useModules, type ModuleId } from '@/lib/modules'
import type { ProfileRole } from '@/lib/profile'

type NavigationItem = {
	href: string
	label: string
	icon: LucideIcon
	moduleId?: ModuleId
	ownerOnly?: boolean
}

const navigation: readonly NavigationItem[] = [
	{ href: '/dashboard', label: 'Обзор', icon: LayoutDashboardIcon },
	{
		href: '/dashboard/profile',
		label: 'Профиль',
		icon: UserRoundIcon,
	},
	{
		href: '/dashboard/masters',
		label: 'Мастеры',
		icon: ScissorsIcon,
		ownerOnly: true,
	},
	{
		href: '/dashboard/bookings',
		label: 'Записи',
		icon: CalendarIcon,
		moduleId: 'booking',
	},
	{ href: '/dashboard/clients', label: 'Клиенты', icon: UsersIcon },
	{
		href: '/dashboard/services',
		label: 'Услуги',
		icon: ScissorsIcon,
		ownerOnly: true,
	},
	{ href: '/dashboard/analytics', label: 'Аналитика', icon: BarChart3Icon },
]

export type DashboardUser = {
	name: string | null
	email: string
	avatarUrl: string | null
}

export function DashboardShell({
	children,
	role,
	user,
}: {
	children: ReactNode
	role: ProfileRole | null
	user: DashboardUser
}) {
	return (
		<ModulesProvider>
			<BookingsProvider>
				<DashboardChrome role={role} user={user}>
					{children}
				</DashboardChrome>
				<Toaster />
			</BookingsProvider>
		</ModulesProvider>
	)
}

function DashboardChrome({
	children,
	role,
	user,
}: {
	children: ReactNode
	role: ProfileRole | null
	user: DashboardUser
}) {
	const pathname = usePathname()
	const { catalog, isConnected, connectedCount } = useModules()
	const canManageModules = role === 'OWNER'
	const visibleNavigation = navigation.filter(
		item =>
			(!item.moduleId || isConnected(item.moduleId)) &&
			(!item.ownerOnly || role === 'OWNER'),
	)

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
									{visibleNavigation.map(item => {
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
						{canManageModules && (
							<SidebarGroup>
								<SidebarGroupLabel>Платформа</SidebarGroupLabel>
								<SidebarGroupContent>
									<SidebarMenu className='gap-1'>
										<SidebarMenuItem>
											<SidebarMenuButton
												isActive={
													pathname === '/dashboard/modules' ||
													pathname.startsWith(
														'/dashboard/modules/',
													)
												}
												tooltip='Модули'
												render={
													<Link href='/dashboard/modules' />
												}
												className='h-10 rounded-lg px-3'
											>
												<BlocksIcon aria-hidden='true' />
												<span>Модули</span>
												<span className='ml-auto rounded-full bg-accent px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-foreground group-data-[collapsible=icon]:hidden'>
													{connectedCount} из{' '}
													{catalog.length}
												</span>
											</SidebarMenuButton>
										</SidebarMenuItem>
									</SidebarMenu>
								</SidebarGroupContent>
							</SidebarGroup>
						)}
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
						<div className='flex items-center gap-3'>
							<div className='flex min-w-0 items-center gap-2.5'>
								<UserAvatar
									name={user.name}
									email={user.email}
									avatarUrl={user.avatarUrl}
									className='size-9'
								/>
								<div className='hidden min-w-0 flex-col leading-tight sm:flex'>
									<span className='max-w-40 truncate text-sm font-medium text-foreground'>
										{user.name ?? user.email}
									</span>
									<span className='max-w-40 truncate text-xs text-muted-foreground'>
										{user.email}
									</span>
								</div>
							</div>
							<ThemeToggle />
						</div>
					</header>
					<div className='flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8'>
						{children}
					</div>
				</SidebarInset>
			</SidebarProvider>
		</TooltipProvider>
	)
}
