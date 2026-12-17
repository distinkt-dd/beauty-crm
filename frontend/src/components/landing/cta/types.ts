export type CtaAction = {
	label: string
	href: string
	variant: 'primary' | 'secondary'
}

export type CtaOffer = {
	badge: string
	title: string
	description: string
	price: string
	oldPrice: string
	discount: string
	note: string
}

export type CtaContent = {
	title: {
		before: string
		accent: string
		after: string
	}
	description: string
	offer: CtaOffer
	guarantee: string
	actions: readonly CtaAction[]
}
