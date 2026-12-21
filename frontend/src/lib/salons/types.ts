import type { z } from 'zod'

import type {
	inviteMasterSchema,
	updateMasterSchema,
	updateSalonSchema,
} from './schemas'

export type SalonRole = 'OWNER' | 'MASTER'
export type JoinRequestStatus =
	| 'PENDING'
	| 'APPROVED'
	| 'REJECTED'
	| 'CANCELLED'
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

export type Salon = {
	id: string
	name: string
	slug: string
	role: SalonRole
	createdAt: string
	updatedAt: string
}

export type SalonJoinRequest = {
	id: string
	userId: string
	status: JoinRequestStatus
	createdAt: string
	updatedAt: string
	user: {
		id: string
		email: string
		name: string | null
		phone: string
	}
}

export type SalonInvitation = {
	id: string
	email: string
	token: string
	status: InvitationStatus
	createdAt: string
	updatedAt: string
}

export type SalonMaster = {
	id: string
	salonId: string
	userId: string
	role: SalonRole
	createdAt: string
	updatedAt: string
	user: {
		id: string
		email: string
		name: string | null
		phone: string
	}
}

export type UpdateSalonPayload = z.infer<typeof updateSalonSchema>
export type InviteMasterPayload = z.infer<typeof inviteMasterSchema>
export type UpdateMasterPayload = z.infer<typeof updateMasterSchema>
