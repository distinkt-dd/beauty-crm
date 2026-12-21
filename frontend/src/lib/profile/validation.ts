import type { ZodError, ZodType } from 'zod'
import { z } from 'zod'

import {
	ApiValidationError,
	type ApiValidationTarget,
	type Validator,
} from '@/lib/api'

import {
	acceptInvitationSchema,
	joinSalonSchema,
	masterJoinModeSchema,
	profileRoleSchema,
	setupProfileSchema,
	updateProfileSchema,
} from './schemas'
import type {
	AcceptInvitationPayload,
	InvitationInfo,
	JoinSalonPayload,
	ProfileFieldErrors,
	SetupProfilePayload,
	UpdateProfilePayload,
	UserProfile,
} from './types'

const timestampSchema = z.string().refine(value => !Number.isNaN(Date.parse(value)), {
	message: 'Дата должна быть корректной датой!',
})

const profileSalonSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	slug: z.string().min(1),
	role: profileRoleSchema,
})

const joinRequestStatusSchema = z.enum([
	'PENDING',
	'APPROVED',
	'REJECTED',
	'CANCELLED',
])

const invitationStatusSchema = z.enum(['PENDING', 'ACCEPTED', 'DECLINED'])

const profileJoinRequestSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	salonName: z.string().min(1),
	status: joinRequestStatusSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const profileInvitationSchema = z.object({
	id: z.string().min(1),
	salonId: z.string().min(1),
	salonName: z.string().min(1),
	email: z.string().min(1),
	status: invitationStatusSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema,
})

const profileShowcasePhotoSchema = z.object({
	id: z.string().min(1),
	url: z.string().min(1),
	createdAt: timestampSchema,
})

const invitationInfoSchema = z.object({
	salonName: z.string().min(1),
	email: z.string().min(1),
	status: invitationStatusSchema,
})

const userProfileSchema = z.object({
	id: z.string().min(1),
	email: z.string().min(1),
	phone: z.string().min(1),
	name: z.string().nullable(),
	role: profileRoleSchema.nullable(),
	avatarUrl: z.string().min(1).nullable(),
	isProfileCompleted: z.boolean(),
	salon: profileSalonSchema.nullable(),
	joinRequest: profileJoinRequestSchema.nullable(),
	invitations: z.array(profileInvitationSchema),
	showcasePhotos: z.array(profileShowcasePhotoSchema),
	createdAt: timestampSchema,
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

export function getProfileFieldErrors(error: ZodError): ProfileFieldErrors {
	const fieldErrors: ProfileFieldErrors = {}
	for (const issue of error.issues) {
		const field = issue.path[0]
		if (
			field === 'name' ||
			field === 'role' ||
			field === 'salonName' ||
			field === 'joinMode' ||
			field === 'salonId'
		) {
			if (!fieldErrors[field]) {
				fieldErrors[field] = issue.message
			}
		}
	}
	return fieldErrors
}

export const validateProfile: Validator<UserProfile> = value =>
	parseSchema(userProfileSchema, value, 'response')

export const validateInvitationInfo: Validator<InvitationInfo> = value =>
	parseSchema(invitationInfoSchema, value, 'response')

export const parseAcceptInvitationBody: Validator<AcceptInvitationPayload> =
	value => parseSchema(acceptInvitationSchema, value, 'body')

export const parseSetupProfileBody: Validator<SetupProfilePayload> = value =>
	parseSchema(setupProfileSchema, value, 'body')

export const parseUpdateProfileBody: Validator<UpdateProfilePayload> =
	value => parseSchema(updateProfileSchema, value, 'body')

export const parseJoinSalonBody: Validator<JoinSalonPayload> = value =>
	parseSchema(joinSalonSchema, value, 'body')

export { masterJoinModeSchema }
