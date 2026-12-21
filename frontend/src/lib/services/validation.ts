import type { ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import { createServiceSchema, updateServiceSchema } from './schemas'
import type {
	CreateServicePayload,
	Service,
	UpdateServicePayload,
} from './types'

const timestampSchema = z
	.string()
	.refine(value => !Number.isNaN(Date.parse(value)), {
		message: 'Дата должна быть корректной датой!',
	})

const servicePhotoSchema = z.object({
	id: z.string().min(1),
	url: z.string().min(1),
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const serviceSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	name: z.string().min(1),
	description: z.string().nullable(),
	price: z.number().int(),
	durationMinutes: z.number().int().positive(),
	photos: z.array(servicePhotoSchema),
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

function parseSchema<T>(
	schema: ZodType<T>,
	value: unknown,
	target: ApiValidationTarget,
): T {
	const result = schema.safeParse(value)
	if (!result.success) {
		throw new ApiValidationError(
			target,
			result.error.issues.map(issue => issue.message),
		)
	}
	return result.data
}

export const validateService: Validator<Service> = value =>
	parseSchema(serviceSchema, value, 'response')

export const validateServices: Validator<Service[]> = value =>
	parseSchema(z.array(serviceSchema), value, 'response')

export const parseCreateServiceBody: Validator<CreateServicePayload> = value =>
	parseSchema(createServiceSchema, value, 'body')

export const parseUpdateServiceBody: Validator<UpdateServicePayload> = value =>
	parseSchema(updateServiceSchema, value, 'body')
