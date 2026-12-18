import type { ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import type { Client } from './types'

const clientSchema = z.object({
	clientPhone: z.string().min(1),
	clientName: z.string().min(1),
	clientEmail: z.string().nullable(),
	visitsCount: z.number().int().nonnegative(),
	lastVisitDate: z.string().min(1),
	lastVisitTime: z.string().min(1),
	firstVisitDate: z.string().min(1),
	totalSpent: z.number().int().nonnegative(),
	lastServiceName: z.string().min(1),
	lastMasterName: z.string().min(1),
	masterNames: z.array(z.string().min(1)),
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

export const validateClients: Validator<Client[]> = value =>
	parseSchema(z.array(clientSchema), value, 'response')
