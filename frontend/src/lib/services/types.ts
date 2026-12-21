import type { z } from 'zod'

import type {
	createServiceSchema,
	serviceFormSchema,
	updateServiceSchema,
} from './schemas'

export type ServicePhoto = {
	id: string
	url: string
	createdAt: string
	updatedAt: string
}

export type Service = {
	id: string
	salonId: string
	name: string
	description: string | null
	price: number
	durationMinutes: number
	photos: ServicePhoto[]
	createdAt: string
	updatedAt: string
}

export type ServiceFormPayload = z.infer<typeof serviceFormSchema>
export type CreateServicePayload = z.infer<typeof createServiceSchema>
export type UpdateServicePayload = z.infer<typeof updateServiceSchema>

export type ServiceFieldErrors = {
	name?: string
	description?: string
	price?: string
	durationMinutes?: string
}
