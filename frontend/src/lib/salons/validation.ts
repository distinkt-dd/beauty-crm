import type { ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import {
	inviteMasterSchema,
	salonRoleSchema,
	updateMasterSchema,
	updateSalonSchema,
} from './schemas'
import type {
	InviteMasterPayload,
	Salon,
	SalonInvitation,
	SalonJoinRequest,
	SalonMaster,
	UpdateMasterPayload,
	UpdateSalonPayload,
} from './types'

const timestampSchema = z
	.string()
	.refine(value => !Number.isNaN(Date.parse(value)), {
		message: 'Дата должна быть корректной датой!',
	})

const salonSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	slug: z.string().min(1),
	role: salonRoleSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const joinRequestStatusSchema = z.enum([
	'PENDING',
	'APPROVED',
	'REJECTED',
	'CANCELLED',
])

const invitationStatusSchema = z.enum(['PENDING', 'ACCEPTED', 'DECLINED'])

const salonJoinRequestSchema = z.object({
	id: z.string().min(1),
	userId: z.string().min(1),
	status: joinRequestStatusSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
	user: z.object({
		id: z.string().min(1),
		email: z.string().min(1),
		name: z.string().nullable(),
		phone: z.string().min(1),
	}),
})

const salonInvitationSchema = z.object({
	id: z.string().min(1),
	email: z.string().min(1),
	token: z.string().min(1),
	status: invitationStatusSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const salonMasterSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	userId: z.string().min(1),
	role: z.literal('MASTER'),
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
	user: z.object({
		id: z.string().min(1),
		email: z.string().min(1),
		name: z.string().nullable(),
		phone: z.string().min(1),
	}),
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

export const validateSalon: Validator<Salon> = value =>
	parseSchema(salonSchema, value, 'response')

export const validateSalonJoinRequests: Validator<SalonJoinRequest[]> = value =>
	parseSchema(z.array(salonJoinRequestSchema), value, 'response')

export const validateSalonInvitations: Validator<SalonInvitation[]> = value =>
	parseSchema(z.array(salonInvitationSchema), value, 'response')

export const validateSalonInvitation: Validator<SalonInvitation> = value =>
	parseSchema(salonInvitationSchema, value, 'response')

export const validateSalonMasters: Validator<SalonMaster[]> = value =>
	parseSchema(z.array(salonMasterSchema), value, 'response')

export const validateSalonMaster: Validator<SalonMaster> = value =>
	parseSchema(salonMasterSchema, value, 'response')

export const parseUpdateSalonBody: Validator<UpdateSalonPayload> = value =>
	parseSchema(updateSalonSchema, value, 'body')

export const parseInviteMasterBody: Validator<InviteMasterPayload> = value =>
	parseSchema(inviteMasterSchema, value, 'body')

export const parseUpdateMasterBody: Validator<UpdateMasterPayload> = value =>
	parseSchema(updateMasterSchema, value, 'body')
