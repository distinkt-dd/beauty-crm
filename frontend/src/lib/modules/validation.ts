import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import type {
	CurrentSalonModules,
	ModuleDefinition,
	SalonModuleConnection,
} from './types'

const moduleStatusSchema = z.enum(['AVAILABLE', 'IN_DEVELOPMENT'])

const moduleDefinitionSchema = z.object({
	id: z.string().min(1),
	title: z.string().min(1),
	category: z.string().min(1),
	description: z.string().min(1),
	features: z.array(z.string()),
	status: moduleStatusSchema,
})

const salonModuleSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	moduleId: z.string().min(1),
	parentId: z.string().min(1).nullable(),
	connectedAt: z.string().min(1),
	module: moduleDefinitionSchema,
})

const currentSalonSchema = z.object({
	salonId: z.string().min(1),
	modules: z.array(salonModuleSchema),
})

const connectModuleBodySchema = z.object({
	moduleId: z.string().trim().min(1),
	parentModuleId: z.string().trim().min(1).optional(),
})

function parseSchema<T>(
	schema: z.ZodType<T>,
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

export const validateModuleCatalog: Validator<ModuleDefinition[]> = value =>
	parseSchema(z.array(moduleDefinitionSchema), value, 'response')

export const validateSalonModule: Validator<SalonModuleConnection> = value =>
	parseSchema(salonModuleSchema, value, 'response')

export const validateCurrentSalon: Validator<CurrentSalonModules> = value =>
	parseSchema(currentSalonSchema, value, 'response')

export const parseConnectModuleBody: Validator<
	z.infer<typeof connectModuleBodySchema>
> = value => parseSchema(connectModuleBodySchema, value, 'body')
