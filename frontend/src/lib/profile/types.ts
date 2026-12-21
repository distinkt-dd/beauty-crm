import type { z } from 'zod'

import type {
	joinSalonSchema,
	setupProfileSchema,
	updateProfileSchema,
} from './schemas'

export type ProfileRole = 'OWNER' | 'MASTER'
export type MasterJoinMode = 'REQUEST' | 'INVITATION'
export type JoinRequestStatus =
	| 'PENDING'
	| 'APPROVED'
	| 'REJECTED'
	| 'CANCELLED'
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

export type ProfileSalon = {
	id: string
	name: string
	slug: string
	role: ProfileRole
}

export type ProfileJoinRequest = {
	id: string
	salonId: string
	salonName: string
	status: JoinRequestStatus
	createdAt: string
	updatedAt: string
}

export type ProfileInvitation = {
	id: string
	salonId: string
	salonName: string
	email: string
	status: InvitationStatus
	createdAt: string
	updatedAt: string
}

export type InvitationInfo = {
	salonName: string
	email: string
	status: InvitationStatus
}

export type AcceptInvitationPayload = {
	name?: string
}

export type ProfileShowcasePhoto = {
	id: string
	url: string
	createdAt: string
}

export type UserProfile = {
	id: string
	email: string
	phone: string
	name: string | null
	role: ProfileRole | null
	avatarUrl: string | null
	isProfileCompleted: boolean
	salon: ProfileSalon | null
	joinRequest: ProfileJoinRequest | null
	invitations: ProfileInvitation[]
	showcasePhotos: ProfileShowcasePhoto[]
	createdAt: string
}

export type SetupProfilePayload = z.infer<typeof setupProfileSchema>
export type UpdateProfilePayload = z.infer<typeof updateProfileSchema>
export type JoinSalonPayload = z.infer<typeof joinSalonSchema>

export type ProfileField =
	| 'name'
	| 'role'
	| 'salonName'
	| 'joinMode'
	| 'salonId'
export type ProfileFieldErrors = Partial<Record<ProfileField, string>>
