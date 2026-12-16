'use client'

import { useState, type CSSProperties } from 'react'
import { ru as dayPickerRu } from 'react-day-picker/locale'
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts'
import {
	ArrowRightIcon,
	BarChart3Icon,
	BellIcon,
	CalendarIcon,
	CheckIcon,
	CircleCheckIcon,
	ClockIcon,
	HeartIcon,
	InfoIcon,
	LayoutDashboardIcon,
	LogOutIcon,
	MoonIcon,
	MoreHorizontalIcon,
	PhoneIcon,
	PlusIcon,
	ScissorsIcon,
	SearchIcon,
	SettingsIcon,
	SparklesIcon,
	SunIcon,
	TrendingUpIcon,
	UserIcon,
	UsersIcon,
} from 'lucide-react'

import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
	Avatar,
	AvatarFallback,
	AvatarGroup,
	AvatarGroupCount,
} from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Calendar } from '@/components/ui/calendar'
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import {
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
	type ChartConfig,
} from '@/components/ui/chart'
import { Checkbox } from '@/components/ui/checkbox'
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from '@/components/ui/combobox'
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator,
	CommandShortcut,
} from '@/components/ui/command'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from '@/components/ui/drawer'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty'
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from '@/components/ui/field'
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from '@/components/ui/input-group'
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from '@/components/ui/item'
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import {
	Pagination,
	PaginationContent,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
} from '@/components/ui/pagination'
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverHeader,
	PopoverTitle,
	PopoverTrigger,
} from '@/components/ui/popover'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet'
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
} from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Toaster, toast } from '@/components/ui/toast'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const serviceItems = [
	{ value: 'manicure', label: 'Маникюр + гель-лак' },
	{ value: 'pedicure', label: 'Педикюр' },
	{ value: 'coloring', label: 'Окрашивание волос' },
	{ value: 'styling', label: 'Укладка' },
]

const masterItems = [
	{ value: 'anna', label: 'Анна Ковалёва' },
	{ value: 'maria', label: 'Мария Соколова' },
	{ value: 'olga', label: 'Ольга Кузнецова' },
]

const clients = [
	'Анна Смирнова',
	'Мария Петрова',
	'Екатерина Соколова',
	'Ольга Николаева',
	'Наталья Кузнецова',
]

const bookings = [
	{
		time: '10:00',
		client: 'Мария Петрова',
		service: 'Маникюр + гель-лак',
		status: 'Подтверждена',
		variant: 'secondary' as const,
	},
	{
		time: '12:00',
		client: 'Екатерина Соколова',
		service: 'Окрашивание волос',
		status: 'Ожидает',
		variant: 'outline' as const,
	},
	{
		time: '14:30',
		client: 'Анна Смирнова',
		service: 'Педикюр',
		status: 'Завершена',
		variant: 'default' as const,
	},
	{
		time: '16:00',
		client: 'Ольга Николаева',
		service: 'Укладка',
		status: 'Отменена',
		variant: 'destructive' as const,
	},
]

const team = [
	{ initials: 'АК', name: 'Анна Ковалёва', role: 'Топ-мастер · маникюр', load: 82 },
	{ initials: 'МС', name: 'Мария Соколова', role: 'Парикмахер-стилист', load: 67 },
	{ initials: 'ОК', name: 'Ольга Кузнецова', role: 'Мастер педикюра', load: 54 },
	{ initials: 'ТВ', name: 'Татьяна Волкова', role: 'Косметолог', load: 40 },
]

const visitsData = [
	{ month: 'Янв', visits: 86 },
	{ month: 'Фев', visits: 102 },
	{ month: 'Мар', visits: 98 },
	{ month: 'Апр', visits: 121 },
	{ month: 'Май', visits: 134 },
	{ month: 'Июн', visits: 148 },
]

const visitsConfig = {
	visits: {
		label: 'Визиты',
		color: 'var(--chart-1)',
	},
} satisfies ChartConfig

const timeSlots = [
	'10:00',
	'10:30',
	'11:00',
	'11:30',
	'12:00',
	'14:30',
	'15:00',
	'16:00',
]

const INITIAL_DATE = new Date(2026, 11, 16)

const faqItems = [
	{
		value: 'booking',
		trigger: 'Как работает онлайн-запись?',
		content:
			'Клиент выбирает услугу, мастера и свободный слот. Запись сразу появляется в календаре кабинета и получает статус «Ожидает».',
	},
	{
		value: 'access',
		trigger: 'Что видит мастер, а что — владелец?',
		content:
			'Владелец видит весь салон: записи, клиентов, загрузку и выручку. Мастер — только своё расписание, свои записи и личные показатели.',
	},
	{
		value: 'double',
		trigger: 'Исключена ли двойная запись на слот?',
		content:
			'Да. Движок слотов учитывает длительность услуги и занятость мастера, а создание записи выполняется атомарно.',
	},
]

function ShowcaseSection({
	title,
	description,
	children,
	className,
}: {
	title: string
	description: string
	children: React.ReactNode
	className?: string
}) {
	return (
		<section className={cn('flex flex-col gap-4', className)}>
			<div className="flex flex-col gap-1">
				<h2 className="font-heading text-xl font-semibold tracking-tight">
					{title}
				</h2>
				<p className="text-sm text-muted-foreground">{description}</p>
			</div>
			{children}
		</section>
	)
}

export default function ShowcasePage() {
	const [commandOpen, setCommandOpen] = useState(false)
	const [date, setDate] = useState<Date | undefined>(INITIAL_DATE)
	const [isDark, setIsDark] = useState(false)

	function toggleTheme() {
		const next = !isDark
		setIsDark(next)
		document.documentElement.classList.toggle('dark', next)
	}

	const formattedDate = date
		? date.toLocaleDateString('ru-RU', {
				day: 'numeric',
				month: 'long',
				year: 'numeric',
			})
		: 'Дата не выбрана'

	return (
		<TooltipProvider delay={200}>
			<div className="min-h-screen bg-background text-foreground">
				<div
					className="h-1 w-full"
					style={{ backgroundImage: 'var(--gradient-primary)' }}
				/>
				<header className="border-b border-border bg-surface-warm/60">
					<div className="mx-auto flex max-w-content flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-end md:justify-between lg:py-10">
						<div className="flex flex-col gap-3">
							<div className="flex items-center gap-2">
								<div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
									<SparklesIcon className="size-4" />
								</div>
								<span className="text-sm font-semibold">beauty-crm</span>
								<Badge variant="secondary">UI kit</Badge>
							</div>
							<h1 className="max-w-2xl font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
								Витрина компонентов
							</h1>
							<p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
								Основные компоненты shadcn/ui на Base UI в палитре beauty-crm:
								кнопки, формы, таблицы, календарь, графики и оверлеи.
							</p>
						</div>
						<Button variant="outline" onClick={toggleTheme} className="w-fit">
							{isDark ? (
								<SunIcon data-icon="inline-start" />
							) : (
								<MoonIcon data-icon="inline-start" />
							)}
							{isDark ? 'Светлая тема' : 'Тёмная тема'}
						</Button>
					</div>
				</header>

				<main className="mx-auto flex w-full max-w-content flex-col gap-10 px-4 py-8 sm:px-6 lg:py-12">
					<ShowcaseSection
						title="Кнопки и статусы"
						description="Действия, размеры, группы, переключатели и бейджи"
					>
						<div className="grid gap-4 lg:grid-cols-2">
							<Card>
								<CardHeader>
									<CardTitle>Кнопки</CardTitle>
									<CardDescription>
										Варианты, размеры, иконки и состояния
									</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-5">
									<div className="flex flex-wrap items-center gap-2">
										<Button>
											<PlusIcon data-icon="inline-start" />
											Новая запись
										</Button>
										<Button variant="secondary">Подтвердить</Button>
										<Button variant="outline">Перенести</Button>
										<Button variant="ghost">Отмена</Button>
										<Button variant="destructive">Удалить</Button>
										<Button variant="link">
											Подробнее
											<ArrowRightIcon data-icon="inline-end" />
										</Button>
									</div>
									<div className="flex flex-wrap items-center gap-2">
										<Button size="sm">Маленькая</Button>
										<Button size="default">Обычная</Button>
										<Button size="lg">Большая</Button>
										<Button size="icon" variant="outline" aria-label="Календарь">
											<CalendarIcon />
										</Button>
										<Button size="icon-sm" variant="ghost" aria-label="Ещё">
											<MoreHorizontalIcon />
										</Button>
									</div>
									<div className="flex flex-wrap items-center gap-2">
										<Button disabled>
											<PlusIcon data-icon="inline-start" />
											Недоступно
										</Button>
										<Button variant="secondary" disabled>
											<Spinner data-icon="inline-start" />
											Сохраняем…
										</Button>
										<ButtonGroup>
											<Button variant="outline">День</Button>
											<Button variant="outline">Неделя</Button>
											<Button variant="outline">Месяц</Button>
										</ButtonGroup>
										<Toggle
											variant="outline"
											aria-label="В избранное"
											defaultPressed
										>
											<HeartIcon />
										</Toggle>
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Бейджи</CardTitle>
									<CardDescription>
										Статусы записей, метки и индикаторы
									</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-5">
									<div className="flex flex-wrap items-center gap-2">
										<Badge>Новая запись</Badge>
										<Badge variant="secondary">Подтверждена</Badge>
										<Badge variant="destructive">Отменена</Badge>
										<Badge variant="outline">Черновик</Badge>
										<Badge variant="ghost">Скрытая</Badge>
										<Badge variant="link">Ссылка</Badge>
									</div>
									<Separator />
									<div className="flex flex-wrap items-center gap-2">
										<Badge variant="secondary">
											<CheckIcon data-icon="inline-start" />
											Визит завершён
										</Badge>
										<Badge variant="outline">
											<ClockIcon data-icon="inline-start" />
											Ожидает подтверждения
										</Badge>
										<Badge>
											<Spinner data-icon="inline-start" />
											Синхронизация
										</Badge>
									</div>
									<Separator />
									<div className="flex flex-wrap items-center gap-3">
										<div className="flex items-center gap-2">
											<Avatar>
												<AvatarFallback>АК</AvatarFallback>
											</Avatar>
											<div className="flex flex-col">
												<span className="text-sm font-medium">Анна Ковалёва</span>
												<span className="text-xs text-muted-foreground">
													Топ-мастер
												</span>
											</div>
										</div>
										<AvatarGroup>
											<Avatar size="sm">
												<AvatarFallback>МС</AvatarFallback>
											</Avatar>
											<Avatar size="sm">
												<AvatarFallback>ОК</AvatarFallback>
											</Avatar>
											<Avatar size="sm">
												<AvatarFallback>ТВ</AvatarFallback>
											</Avatar>
											<AvatarGroupCount>+3</AvatarGroupCount>
										</AvatarGroup>
									</div>
								</CardContent>
							</Card>
						</div>
					</ShowcaseSection>

					<ShowcaseSection
						title="Форма записи"
						description="Поля, выбор услуги и мастера, переключатели и поиск клиента"
					>
						<div className="grid gap-4 lg:grid-cols-5">
							<Card className="lg:col-span-3">
								<CardHeader>
									<CardTitle>Карточка клиента</CardTitle>
									<CardDescription>
										Field, Input, InputGroup, Select и Textarea
									</CardDescription>
								</CardHeader>
								<CardContent>
									<FieldGroup>
										<div className="grid gap-4 sm:grid-cols-2">
											<Field>
												<FieldLabel htmlFor="showcase-name">Имя</FieldLabel>
												<Input
													id="showcase-name"
													placeholder="Анна Смирнова"
												/>
											</Field>
											<Field>
												<FieldLabel htmlFor="showcase-phone">
													Телефон
												</FieldLabel>
												<InputGroup>
													<InputGroupAddon>
														<PhoneIcon />
													</InputGroupAddon>
													<InputGroupInput
														id="showcase-phone"
														placeholder="+7 (999) 123-45-67"
													/>
												</InputGroup>
											</Field>
										</div>
										<Field>
											<FieldLabel htmlFor="showcase-service">
												Услуга
											</FieldLabel>
											<Select items={serviceItems} defaultValue="manicure">
												<SelectTrigger id="showcase-service" className="w-full">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectGroup>
														{serviceItems.map((item) => (
															<SelectItem key={item.value} value={item.value}>
																{item.label}
															</SelectItem>
														))}
													</SelectGroup>
												</SelectContent>
											</Select>
										</Field>
										<div className="grid gap-4 sm:grid-cols-2">
											<Field>
												<FieldLabel htmlFor="showcase-master">
													Мастер
												</FieldLabel>
												<Select items={masterItems} defaultValue="anna">
													<SelectTrigger
														id="showcase-master"
														className="w-full"
													>
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														<SelectGroup>
															{masterItems.map((item) => (
																<SelectItem key={item.value} value={item.value}>
																	{item.label}
																</SelectItem>
															))}
														</SelectGroup>
													</SelectContent>
												</Select>
											</Field>
											<Field>
												<FieldLabel htmlFor="showcase-date">Дата</FieldLabel>
												<InputGroup>
													<InputGroupAddon>
														<CalendarIcon />
													</InputGroupAddon>
													<InputGroupInput
														id="showcase-date"
														defaultValue="16.12.2026"
													/>
												</InputGroup>
											</Field>
										</div>
										<Field>
											<FieldLabel htmlFor="showcase-comment">
												Комментарий
											</FieldLabel>
											<Textarea
												id="showcase-comment"
												placeholder="Пожелания к визиту"
											/>
										</Field>
									</FieldGroup>
								</CardContent>
							</Card>

							<Card className="lg:col-span-2">
								<CardHeader>
									<CardTitle>Параметры записи</CardTitle>
									<CardDescription>
										Switch, Checkbox, RadioGroup и Combobox
									</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-5">
									<Field orientation="horizontal">
										<FieldContent>
											<FieldLabel htmlFor="showcase-online">
												Онлайн-запись открыта
											</FieldLabel>
											<FieldDescription>
												Клиенты могут бронировать свободные слоты
											</FieldDescription>
										</FieldContent>
										<Switch id="showcase-online" defaultChecked />
									</Field>

									<FieldSet>
										<FieldLegend variant="label">Мастер</FieldLegend>
										<RadioGroup defaultValue="any" className="gap-3">
											<Field orientation="horizontal">
												<RadioGroupItem value="any" id="showcase-master-any" />
												<FieldLabel htmlFor="showcase-master-any">
													Любой подходящий мастер
												</FieldLabel>
											</Field>
											<Field orientation="horizontal">
												<RadioGroupItem value="anna" id="showcase-master-anna" />
												<FieldLabel htmlFor="showcase-master-anna">
													Анна Ковалёва
												</FieldLabel>
											</Field>
											<Field orientation="horizontal">
												<RadioGroupItem value="maria" id="showcase-master-maria" />
												<FieldLabel htmlFor="showcase-master-maria">
													Мария Соколова
												</FieldLabel>
											</Field>
										</RadioGroup>
									</FieldSet>

									<Field orientation="horizontal">
										<Checkbox id="showcase-remind" defaultChecked />
										<FieldLabel htmlFor="showcase-remind">
											Напомнить клиенту за 24 часа
										</FieldLabel>
									</Field>
									<Field orientation="horizontal">
										<Checkbox id="showcase-consent" />
										<FieldLabel htmlFor="showcase-consent">
											Согласие на обработку данных
										</FieldLabel>
									</Field>

									<Separator />

									<Field>
										<FieldLabel htmlFor="showcase-client-search">
											Клиент
										</FieldLabel>
										<Combobox items={clients}>
											<ComboboxInput
												id="showcase-client-search"
												placeholder="Найти клиента…"
												className="w-full"
											/>
											<ComboboxContent>
												<ComboboxEmpty>Клиент не найден</ComboboxEmpty>
												<ComboboxList>
													{(item) => (
														<ComboboxItem key={item} value={item}>
															{item}
														</ComboboxItem>
													)}
												</ComboboxList>
											</ComboboxContent>
										</Combobox>
									</Field>

									<div className="flex flex-wrap gap-2">
										<Button>Создать запись</Button>
										<Button variant="outline">Очистить</Button>
									</div>
								</CardContent>
							</Card>
						</div>
					</ShowcaseSection>

					<ShowcaseSection
						title="Данные и контент"
						description="Таблица, вкладки, пустое состояние, карточки и прокрутка"
					>
						<div className="grid gap-4 lg:grid-cols-3">
							<Card className="lg:col-span-2">
								<CardHeader>
									<CardTitle>Последние записи</CardTitle>
									<CardDescription>
										Tabs, Table, Badge и Empty
									</CardDescription>
								</CardHeader>
								<CardContent>
									<Tabs defaultValue="today" className="gap-4">
										<TabsList>
											<TabsTrigger value="today">Сегодня</TabsTrigger>
											<TabsTrigger value="week">Неделя</TabsTrigger>
											<TabsTrigger value="empty">Пусто</TabsTrigger>
										</TabsList>
										<TabsContent value="today">
											<Table>
												<TableHeader>
													<TableRow>
														<TableHead>Время</TableHead>
														<TableHead>Клиент</TableHead>
														<TableHead>Услуга</TableHead>
														<TableHead>Статус</TableHead>
													</TableRow>
												</TableHeader>
												<TableBody>
													{bookings.map((booking) => (
														<TableRow key={booking.time}>
															<TableCell className="font-medium">
																{booking.time}
															</TableCell>
															<TableCell>{booking.client}</TableCell>
															<TableCell>{booking.service}</TableCell>
															<TableCell>
																<Badge variant={booking.variant}>
																	{booking.status}
																</Badge>
															</TableCell>
														</TableRow>
													))}
												</TableBody>
											</Table>
										</TabsContent>
										<TabsContent value="week">
											<p className="py-6 text-sm text-muted-foreground">
												За неделю — 24 записи. Вкладки переключают
												содержимое без перезагрузки страницы.
											</p>
										</TabsContent>
										<TabsContent value="empty">
											<Empty className="border">
												<EmptyHeader>
													<EmptyMedia variant="icon">
														<CalendarIcon />
													</EmptyMedia>
													<EmptyTitle>Записей пока нет</EmptyTitle>
													<EmptyDescription>
														Когда клиенты запишутся онлайн, они появятся здесь.
													</EmptyDescription>
												</EmptyHeader>
												<EmptyContent>
													<Button size="sm">
														<PlusIcon data-icon="inline-start" />
														Создать запись
													</Button>
												</EmptyContent>
											</Empty>
										</TabsContent>
									</Tabs>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Команда</CardTitle>
									<CardDescription>ScrollArea и Item</CardDescription>
									<CardAction>
										<AvatarGroup>
											<Avatar size="sm">
												<AvatarFallback>АК</AvatarFallback>
											</Avatar>
											<Avatar size="sm">
												<AvatarFallback>МС</AvatarFallback>
											</Avatar>
											<AvatarGroupCount>+3</AvatarGroupCount>
										</AvatarGroup>
									</CardAction>
								</CardHeader>
								<CardContent>
									<ScrollArea className="h-72 pr-3">
										<ItemGroup className="gap-2">
											{team.map((member) => (
												<Item key={member.name} variant="outline">
													<ItemMedia>
														<Avatar>
															<AvatarFallback>{member.initials}</AvatarFallback>
														</Avatar>
													</ItemMedia>
													<ItemContent>
														<ItemTitle>{member.name}</ItemTitle>
														<ItemDescription>{member.role}</ItemDescription>
													</ItemContent>
													<ItemActions>
														<Badge variant="outline">{member.load}%</Badge>
													</ItemActions>
												</Item>
											))}
										</ItemGroup>
									</ScrollArea>
								</CardContent>
							</Card>
						</div>
					</ShowcaseSection>

					<ShowcaseSection
						title="Календарь и аналитика"
						description="График на Recharts, выбор даты и времени"
					>
						<div className="grid gap-4 lg:grid-cols-5">
							<Card className="lg:col-span-3">
								<CardHeader>
									<CardTitle>Динамика записей</CardTitle>
									<CardDescription>
										Количество визитов за последние 6 месяцев
									</CardDescription>
									<CardAction>
										<Badge variant="secondary">+18%</Badge>
									</CardAction>
								</CardHeader>
								<CardContent>
									<ChartContainer config={visitsConfig} className="h-56 w-full">
										<AreaChart
											accessibilityLayer
											data={visitsData}
											margin={{ left: 12, right: 12 }}
										>
											<CartesianGrid vertical={false} />
											<XAxis
												dataKey="month"
												tickLine={false}
												axisLine={false}
												tickMargin={8}
											/>
											<ChartTooltip
												cursor={false}
												content={<ChartTooltipContent indicator="line" />}
											/>
											<Area
												dataKey="visits"
												type="natural"
												fill="var(--color-visits)"
												fillOpacity={0.25}
												stroke="var(--color-visits)"
												strokeWidth={2}
											/>
										</AreaChart>
									</ChartContainer>
								</CardContent>
								<CardFooter>
									<div className="flex items-center gap-2 text-sm text-muted-foreground">
										<TrendingUpIcon className="size-4 text-primary" />
										Визиты растут третий месяц подряд
									</div>
								</CardFooter>
							</Card>

							<Card className="lg:col-span-2">
								<CardHeader>
									<CardTitle>Дата и время</CardTitle>
									<CardDescription>Calendar и ToggleGroup</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-4">
									<Calendar
										mode="single"
										selected={date}
										onSelect={setDate}
										defaultMonth={INITIAL_DATE}
										today={INITIAL_DATE}
										locale={dayPickerRu}
										className="mx-auto"
									/>
									<div className="flex flex-col gap-2">
										<p className="text-sm text-muted-foreground">
											Выбрано:{' '}
											<span className="font-medium text-foreground">
												{formattedDate}
											</span>
										</p>
										<ToggleGroup
											defaultValue={['10:30']}
											variant="outline"
											size="sm"
											spacing={2}
											className="flex-wrap"
										>
											{timeSlots.map((slot) => (
												<ToggleGroupItem key={slot} value={slot}>
													{slot}
												</ToggleGroupItem>
											))}
										</ToggleGroup>
									</div>
								</CardContent>
							</Card>
						</div>
					</ShowcaseSection>

					<ShowcaseSection
						title="Навигация и структура"
						description="Меню, хлебные крошки, пагинация, справка и sidebar"
					>
						<div className="grid gap-4 lg:grid-cols-5">
							<Card className="lg:col-span-2">
								<CardHeader>
									<CardTitle>Навигация</CardTitle>
									<CardDescription>
										NavigationMenu, Breadcrumb и Pagination
									</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-4">
									<NavigationMenu>
										<NavigationMenuList>
											<NavigationMenuItem>
												<NavigationMenuTrigger>
													Возможности
												</NavigationMenuTrigger>
												<NavigationMenuContent>
													<ul className="grid w-64 gap-1 p-2">
														<li>
															<NavigationMenuLink href="#">
																Онлайн-запись
															</NavigationMenuLink>
														</li>
														<li>
															<NavigationMenuLink href="#">
																Расписание мастеров
															</NavigationMenuLink>
														</li>
														<li>
															<NavigationMenuLink href="#">
																Статистика и конверсия
															</NavigationMenuLink>
														</li>
													</ul>
												</NavigationMenuContent>
											</NavigationMenuItem>
											<NavigationMenuItem>
												<NavigationMenuLink
													href="#"
													className={navigationMenuTriggerStyle()}
												>
													Модули
												</NavigationMenuLink>
											</NavigationMenuItem>
											<NavigationMenuItem>
												<NavigationMenuLink
													href="#"
													className={navigationMenuTriggerStyle()}
												>
													Тарифы
												</NavigationMenuLink>
											</NavigationMenuItem>
										</NavigationMenuList>
									</NavigationMenu>
									<Separator />
									<Breadcrumb>
										<BreadcrumbList>
											<BreadcrumbItem>
												<BreadcrumbLink href="#">Кабинет</BreadcrumbLink>
											</BreadcrumbItem>
											<BreadcrumbSeparator />
											<BreadcrumbItem>
												<BreadcrumbLink href="#">Записи</BreadcrumbLink>
											</BreadcrumbItem>
											<BreadcrumbSeparator />
											<BreadcrumbItem>
												<BreadcrumbPage>Карточка записи</BreadcrumbPage>
											</BreadcrumbItem>
										</BreadcrumbList>
									</Breadcrumb>
									<Separator />
									<Pagination>
										<PaginationContent>
											<PaginationItem>
												<PaginationPrevious href="#" />
											</PaginationItem>
											<PaginationItem>
												<PaginationLink href="#" isActive>
													1
												</PaginationLink>
											</PaginationItem>
											<PaginationItem>
												<PaginationLink href="#">2</PaginationLink>
											</PaginationItem>
											<PaginationItem>
												<PaginationLink href="#">3</PaginationLink>
											</PaginationItem>
											<PaginationItem>
												<PaginationEllipsis />
											</PaginationItem>
											<PaginationItem>
												<PaginationNext href="#" />
											</PaginationItem>
										</PaginationContent>
									</Pagination>
								</CardContent>
							</Card>

							<Card className="lg:col-span-3">
								<CardHeader>
									<CardTitle>Справка и детали</CardTitle>
									<CardDescription>Accordion и Collapsible</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-4">
									<Accordion>
										{faqItems.map((item) => (
											<AccordionItem key={item.value} value={item.value}>
												<AccordionTrigger>{item.trigger}</AccordionTrigger>
												<AccordionContent>{item.content}</AccordionContent>
											</AccordionItem>
										))}
									</Accordion>
									<Separator />
									<Collapsible>
										<div className="flex items-center justify-between gap-3">
											<div className="flex flex-col gap-0.5">
												<p className="text-sm font-medium">
													Реквизиты салона
												</p>
												<p className="text-sm text-muted-foreground">
													ИНН, адрес и контакты
												</p>
											</div>
											<CollapsibleTrigger
												render={<Button variant="ghost" size="sm" />}
											>
												Показать
											</CollapsibleTrigger>
										</div>
										<CollapsibleContent className="pt-3 text-sm text-muted-foreground">
											ИП Волкова И. А. · ИНН 770000000000 · Москва, ул.
											Примерная, 12 · +7 (495) 000-00-00
										</CollapsibleContent>
									</Collapsible>
								</CardContent>
							</Card>
						</div>

						<Card>
							<CardHeader>
								<CardTitle>Sidebar</CardTitle>
								<CardDescription>Навигация кабинета салона</CardDescription>
							</CardHeader>
							<CardContent>
								<SidebarProvider
									className="h-72 min-h-0 overflow-hidden rounded-xl border border-border"
									style={{ '--sidebar-width': '12.5rem' } as CSSProperties}
								>
									<Sidebar collapsible="none">
										<SidebarHeader className="p-3">
											<div className="flex items-center gap-2 px-1">
												<div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
													<SparklesIcon className="size-4" />
												</div>
												<span className="text-sm font-semibold">beauty-crm</span>
											</div>
										</SidebarHeader>
										<SidebarContent>
											<SidebarGroup>
												<SidebarGroupLabel>Кабинет</SidebarGroupLabel>
												<SidebarGroupContent>
													<SidebarMenu>
														<SidebarMenuItem>
															<SidebarMenuButton isActive>
																<LayoutDashboardIcon />
																<span>Обзор</span>
															</SidebarMenuButton>
														</SidebarMenuItem>
														<SidebarMenuItem>
															<SidebarMenuButton>
																<CalendarIcon />
																<span>Записи</span>
															</SidebarMenuButton>
														</SidebarMenuItem>
														<SidebarMenuItem>
															<SidebarMenuButton>
																<UsersIcon />
																<span>Клиенты</span>
															</SidebarMenuButton>
														</SidebarMenuItem>
														<SidebarMenuItem>
															<SidebarMenuButton>
																<ScissorsIcon />
																<span>Услуги</span>
															</SidebarMenuButton>
														</SidebarMenuItem>
														<SidebarMenuItem>
															<SidebarMenuButton>
																<BarChart3Icon />
																<span>Аналитика</span>
															</SidebarMenuButton>
														</SidebarMenuItem>
													</SidebarMenu>
												</SidebarGroupContent>
											</SidebarGroup>
										</SidebarContent>
										<SidebarFooter className="p-3">
											<div className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
												<Avatar size="sm">
													<AvatarFallback>ИВ</AvatarFallback>
												</Avatar>
												<div className="flex flex-col text-xs">
													<span className="font-medium text-foreground">
														Ирина Волкова
													</span>
													<span className="text-muted-foreground">Владелец</span>
												</div>
											</div>
										</SidebarFooter>
									</Sidebar>
									<div className="flex flex-1 flex-col gap-2 bg-background p-4">
										<p className="text-sm font-medium">Обзор салона</p>
										<p className="text-sm text-muted-foreground">
											Содержимое страницы кабинета.
										</p>
									</div>
								</SidebarProvider>
							</CardContent>
						</Card>
					</ShowcaseSection>

					<ShowcaseSection
						title="Оверлеи и всплывающие элементы"
						description="Диалоги, панели, меню, подсказки и командный поиск"
					>
						<div className="grid gap-4 lg:grid-cols-2">
							<Card>
								<CardHeader>
									<CardTitle>Диалоги и панели</CardTitle>
									<CardDescription>
										Dialog, AlertDialog, Sheet и Drawer
									</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-wrap gap-2">
									<Dialog>
										<DialogTrigger render={<Button variant="outline" />}>
											Диалог
										</DialogTrigger>
										<DialogContent>
											<DialogHeader>
												<DialogTitle>Новая запись</DialogTitle>
												<DialogDescription>
													Заполните данные клиента и подтвердите время
													визита.
												</DialogDescription>
											</DialogHeader>
											<FieldGroup>
												<Field>
													<FieldLabel htmlFor="showcase-dialog-name">
														Имя клиента
													</FieldLabel>
													<Input
														id="showcase-dialog-name"
														placeholder="Анна Смирнова"
													/>
												</Field>
											</FieldGroup>
											<DialogFooter>
												<DialogClose
													render={<Button variant="outline" />}
												>
													Отмена
												</DialogClose>
												<Button>Сохранить</Button>
											</DialogFooter>
										</DialogContent>
									</Dialog>

									<AlertDialog>
										<AlertDialogTrigger
											render={<Button variant="outline" />}
										>
											Подтверждение
										</AlertDialogTrigger>
										<AlertDialogContent>
											<AlertDialogHeader>
												<AlertDialogTitle>
													Отменить запись?
												</AlertDialogTitle>
												<AlertDialogDescription>
													Клиент получит уведомление об отмене. Это
													действие нельзя отменить.
												</AlertDialogDescription>
											</AlertDialogHeader>
											<AlertDialogFooter>
												<AlertDialogCancel>Оставить</AlertDialogCancel>
												<AlertDialogAction>Отменить запись</AlertDialogAction>
											</AlertDialogFooter>
										</AlertDialogContent>
									</AlertDialog>

									<Sheet>
										<SheetTrigger render={<Button variant="outline" />}>
											Панель
										</SheetTrigger>
										<SheetContent>
											<SheetHeader>
												<SheetTitle>Фильтры</SheetTitle>
												<SheetDescription>
													Настройте период и статусы записей.
												</SheetDescription>
											</SheetHeader>
											<div className="flex flex-col gap-4 px-4">
												<Field>
													<FieldLabel htmlFor="showcase-sheet-client">
														Клиент
													</FieldLabel>
													<Input
														id="showcase-sheet-client"
														placeholder="Имя или телефон"
													/>
												</Field>
												<Field orientation="horizontal">
													<Checkbox
														id="showcase-sheet-confirmed"
														defaultChecked
													/>
													<FieldLabel htmlFor="showcase-sheet-confirmed">
														Только подтверждённые
													</FieldLabel>
												</Field>
											</div>
											<SheetFooter>
												<Button>Применить</Button>
												<SheetClose
													render={<Button variant="outline" />}
												>
													Сбросить
												</SheetClose>
											</SheetFooter>
										</SheetContent>
									</Sheet>

									<Drawer showSwipeHandle>
										<DrawerTrigger render={<Button variant="outline" />}>
											Drawer
										</DrawerTrigger>
										<DrawerContent>
											<DrawerHeader>
												<DrawerTitle>Быстрая запись</DrawerTitle>
												<DrawerDescription>
													Выберите услугу и удобное время.
												</DrawerDescription>
											</DrawerHeader>
											<div className="p-4 text-sm text-muted-foreground">
												Свободные слоты на 16 декабря: 10:30, 12:00,
												14:30, 16:00.
											</div>
											<DrawerFooter>
												<DrawerClose
													render={<Button variant="outline" />}
												>
													Закрыть
												</DrawerClose>
											</DrawerFooter>
										</DrawerContent>
									</Drawer>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Меню и подсказки</CardTitle>
									<CardDescription>
										DropdownMenu, Popover, Tooltip, HoverCard и Command
									</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-wrap gap-2">
									<DropdownMenu>
										<DropdownMenuTrigger
											render={<Button variant="outline" />}
										>
											Меню профиля
										</DropdownMenuTrigger>
										<DropdownMenuContent align="start">
											<DropdownMenuGroup>
												<DropdownMenuLabel>
													Ирина Волкова
												</DropdownMenuLabel>
												<DropdownMenuItem>
													<UserIcon />
													Профиль
													<DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
												</DropdownMenuItem>
												<DropdownMenuItem>
													<SettingsIcon />
													Настройки
													<DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
												</DropdownMenuItem>
											</DropdownMenuGroup>
											<DropdownMenuSeparator />
											<DropdownMenuItem variant="destructive">
												<LogOutIcon />
												Выйти
											</DropdownMenuItem>
										</DropdownMenuContent>
									</DropdownMenu>

									<Popover>
										<PopoverTrigger render={<Button variant="outline" />}>
											Поповер
										</PopoverTrigger>
										<PopoverContent align="start">
											<PopoverHeader>
												<PopoverTitle>Загрузка мастеров</PopoverTitle>
												<PopoverDescription>
													Средняя загрузка салона на этой неделе — 61%.
												</PopoverDescription>
											</PopoverHeader>
										</PopoverContent>
									</Popover>

									<Tooltip>
										<TooltipTrigger
											render={
												<Button
													variant="outline"
													size="icon"
													aria-label="Уведомления"
												/>
											}
										>
											<BellIcon />
										</TooltipTrigger>
										<TooltipContent>Уведомления салона</TooltipContent>
									</Tooltip>

									<HoverCard>
										<HoverCardTrigger
											delay={100}
											closeDelay={100}
											render={<Button variant="outline" />}
										>
											Карточка клиента
										</HoverCardTrigger>
										<HoverCardContent align="start">
											<div className="flex items-center gap-3">
												<Avatar>
													<AvatarFallback>АС</AvatarFallback>
												</Avatar>
												<div className="flex flex-col gap-0.5">
													<span className="font-medium">
														Анна Смирнова
													</span>
													<span className="text-muted-foreground">
														+7 (999) 123-45-67 · 4 визита
													</span>
												</div>
											</div>
										</HoverCardContent>
									</HoverCard>

									<Button
										variant="outline"
										onClick={() => setCommandOpen(true)}
									>
										<SearchIcon data-icon="inline-start" />
										Поиск по CRM
									</Button>

									<CommandDialog
										open={commandOpen}
										onOpenChange={setCommandOpen}
										title="Поиск по CRM"
										description="Быстрый переход по разделам"
									>
										<CommandInput placeholder="Введите команду или запрос…" />
										<CommandList>
											<CommandEmpty>Ничего не найдено.</CommandEmpty>
											<CommandGroup heading="Перейти">
												<CommandItem>
													<LayoutDashboardIcon />
													<span>Обзор</span>
													<CommandShortcut>⌘1</CommandShortcut>
												</CommandItem>
												<CommandItem>
													<CalendarIcon />
													<span>Записи</span>
													<CommandShortcut>⌘2</CommandShortcut>
												</CommandItem>
												<CommandItem>
													<UsersIcon />
													<span>Клиенты</span>
													<CommandShortcut>⌘3</CommandShortcut>
												</CommandItem>
											</CommandGroup>
											<CommandSeparator />
											<CommandGroup heading="Действия">
												<CommandItem>
													<PlusIcon />
													<span>Новая запись</span>
												</CommandItem>
											</CommandGroup>
										</CommandList>
									</CommandDialog>
								</CardContent>
							</Card>
						</div>
					</ShowcaseSection>

					<ShowcaseSection
						title="Состояния и обратная связь"
						description="Алерты, тосты, скелетоны, спиннеры и прогресс"
					>
						<div className="grid gap-4 lg:grid-cols-3">
							<Card>
								<CardHeader>
									<CardTitle>Уведомления</CardTitle>
									<CardDescription>Alert и Toast</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-3">
									<Alert>
										<CircleCheckIcon />
										<AlertTitle>Запись подтверждена</AlertTitle>
										<AlertDescription>
											Клиент увидит статус в онлайн-записи.
										</AlertDescription>
									</Alert>
									<Alert variant="destructive">
										<InfoIcon />
										<AlertTitle>Слот уже занят</AlertTitle>
										<AlertDescription>
											Выберите другое время или мастера.
										</AlertDescription>
									</Alert>
									<Button
										variant="outline"
										size="sm"
										className="w-fit"
										onClick={() =>
											toast.add({
												title: 'Запись создана',
												description:
													'Анна Смирнова · 16 декабря, 14:30',
												type: 'success',
											})
										}
									>
										<CircleCheckIcon data-icon="inline-start" />
										Показать тост
									</Button>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Загрузка</CardTitle>
									<CardDescription>Skeleton и Spinner</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-5">
									<div className="flex items-center gap-3">
										<Skeleton className="size-10 rounded-full" />
										<div className="flex flex-1 flex-col gap-2">
											<Skeleton className="h-3 w-2/3" />
											<Skeleton className="h-3 w-1/2" />
										</div>
									</div>
									<div className="flex flex-col gap-2">
										<Skeleton className="h-3 w-full" />
										<Skeleton className="h-3 w-5/6" />
										<Skeleton className="h-3 w-3/5" />
									</div>
									<div className="flex flex-wrap items-center gap-4">
										<Spinner className="size-4 text-muted-foreground" />
										<Spinner className="size-5 text-primary" />
										<Button variant="secondary" disabled>
											<Spinner data-icon="inline-start" />
											Загрузка…
										</Button>
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Прогресс</CardTitle>
									<CardDescription>Progress с подписями</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-5">
									<Progress value={64}>
										<ProgressLabel>Загрузка мастеров</ProgressLabel>
										<ProgressValue />
									</Progress>
									<Progress value={41}>
										<ProgressLabel>Повторные клиенты</ProgressLabel>
										<ProgressValue />
									</Progress>
									<Progress value={92}>
										<ProgressLabel>Заполненность расписания</ProgressLabel>
										<ProgressValue />
									</Progress>
								</CardContent>
							</Card>
						</div>
					</ShowcaseSection>
				</main>
			</div>
			<Toaster />
		</TooltipProvider>
	)
}
