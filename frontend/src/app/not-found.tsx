import { ArrowLeftIcon, LayoutDashboardIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import {
	StatusScreen,
	statusActionPrimary,
	statusActionSecondary,
} from '@/components/errors/status-screen'
import { Underline } from '@/components/landing/shared/underline'

export const metadata: Metadata = {
	title: 'Страница не найдена — beauty-crm',
	description: 'Запрошенная страница не существует или была перемещена.',
}

export default function NotFound() {
	return (
		<StatusScreen
			code='404'
			badge='Ошибка 404'
			title={
				<>
					Страница{' '}
					<span className='relative inline-block'>
						не найдена
						<Underline className='-bottom-1.5 left-0 h-2.5 w-full' />
					</span>
				</>
			}
			description='Возможно, ссылка устарела или в адресе есть опечатка. Проверьте адрес или вернитесь на главную.'
			actions={
				<>
					<Link href='/' className={statusActionPrimary}>
						<ArrowLeftIcon aria-hidden='true' className='size-4' />
						На главную
					</Link>
					<Link href='/dashboard' className={statusActionSecondary}>
						<LayoutDashboardIcon aria-hidden='true' className='size-4' />
						В личный кабинет
					</Link>
				</>
			}
		/>
	)
}
