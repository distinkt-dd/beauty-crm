import { CrownIcon, HeartIcon, UserRoundIcon } from 'lucide-react'

import type { AudienceItem } from './types'

export const audienceItems: readonly AudienceItem[] = [
	{
		title: 'Владельцу салона',
		description: 'Загрузка, выручка и все подключённые модули на одном экране',
		icon: CrownIcon,
	},
	{
		title: 'Мастеру',
		description: 'Своё расписание, свои записи и свои показатели',
		icon: UserRoundIcon,
	},
	{
		title: 'Клиенту',
		description: 'Запись в пару кликов без звонков и переписок',
		icon: HeartIcon,
	},
]
