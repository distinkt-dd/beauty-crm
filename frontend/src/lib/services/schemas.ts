import { z } from 'zod'

export const SERVICE_MAX_PHOTOS = 3
export const SERVICE_NAME_MAX_LENGTH = 150
export const SERVICE_DESCRIPTION_MAX_LENGTH = 2000
export const SERVICE_PRICE_MAX = 100000000

const serviceNameSchema = z
	.string({ error: 'Название услуги должно быть строкой!' })
	.trim()
	.min(1, { error: 'Укажите название услуги!' })
	.max(SERVICE_NAME_MAX_LENGTH, {
		error: 'Название услуги не может быть больше 150 символов!',
	})

const serviceDescriptionSchema = z
	.string({ error: 'Описание услуги должно быть строкой!' })
	.trim()
	.max(SERVICE_DESCRIPTION_MAX_LENGTH, {
		error: 'Описание услуги не может быть больше 2000 символов!',
	})

const servicePriceSchema = z
	.number({ error: 'Цена должна быть числом!' })
	.int({ error: 'Цена должна быть целым числом!' })
	.min(0, { error: 'Цена не может быть отрицательной!' })
	.max(SERVICE_PRICE_MAX, {
		error: 'Цена не может превышать 100 000 000!',
	})

export const serviceFormSchema = z.object({
	name: serviceNameSchema,
	description: serviceDescriptionSchema,
	price: z
		.string({ error: 'Цена должна быть строкой!' })
		.trim()
		.min(1, { error: 'Укажите цену услуги!' })
		.regex(/^\d+$/, { error: 'Цена должна быть целым числом!' })
		.transform(Number)
		.pipe(servicePriceSchema),
})

export const createServiceSchema = z.object({
	name: serviceNameSchema,
	description: serviceDescriptionSchema.optional(),
	price: servicePriceSchema,
})

export const updateServiceSchema = createServiceSchema
