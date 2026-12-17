import { ApiError, ApiValidationError, api, type ApiClient } from '@/lib/api'

import type {
	InviteMasterPayload,
	Salon,
	SalonInvitation,
	SalonJoinRequest,
	SalonMaster,
	UpdateMasterPayload,
	UpdateSalonPayload,
} from './types'
import {
	parseInviteMasterBody,
	parseUpdateMasterBody,
	parseUpdateSalonBody,
	validateSalon,
	validateSalonInvitation,
	validateSalonInvitations,
	validateSalonJoinRequests,
	validateSalonMaster,
	validateSalonMasters,
} from './validation'

export function createSalonsApi(client: ApiClient = api) {
	return {
		getCurrent() {
			return client.get<Salon>('/salons/current', {
				validateResponse: validateSalon,
			})
		},
		updateCurrent(payload: UpdateSalonPayload) {
			return client.patch<Salon, UpdateSalonPayload>(
				'/salons/current',
				payload,
				{
					validateBody: parseUpdateSalonBody,
					validateResponse: validateSalon,
				},
			)
		},
		getJoinRequests() {
			return client.get<SalonJoinRequest[]>(
				'/salons/current/join-requests',
				{
					validateResponse: validateSalonJoinRequests,
				},
			)
		},
		approveJoinRequest(requestId: string) {
			return client.post<void, Record<string, never>>(
				`/salons/current/join-requests/${encodeURIComponent(requestId)}/approve`,
				{},
			)
		},
		rejectJoinRequest(requestId: string) {
			return client.post<void, Record<string, never>>(
				`/salons/current/join-requests/${encodeURIComponent(requestId)}/reject`,
				{},
			)
		},
		getInvitations() {
			return client.get<SalonInvitation[]>('/salons/current/invitations', {
				validateResponse: validateSalonInvitations,
			})
		},
		inviteMaster(payload: InviteMasterPayload) {
			return client.post<SalonInvitation, InviteMasterPayload>(
				'/salons/current/invitations',
				payload,
				{
					validateBody: parseInviteMasterBody,
					validateResponse: validateSalonInvitation,
				},
			)
		},
		deleteInvitation(invitationId: string) {
			return client.delete<void>(
				`/salons/current/invitations/${encodeURIComponent(invitationId)}`,
			)
		},
		getMasters() {
			return client.get<SalonMaster[]>('/salons/current/masters', {
				validateResponse: validateSalonMasters,
			})
		},
		updateMaster(masterId: string, payload: UpdateMasterPayload) {
			return client.patch<SalonMaster, UpdateMasterPayload>(
				`/salons/current/masters/${encodeURIComponent(masterId)}`,
				payload,
				{
					validateBody: parseUpdateMasterBody,
					validateResponse: validateSalonMaster,
				},
			)
		},
		deleteMaster(masterId: string) {
			return client.delete<void>(
				`/salons/current/masters/${encodeURIComponent(masterId)}`,
			)
		},
	}
}

export const salonsApi = createSalonsApi()

export function getSalonsErrorMessage(error: unknown): string {
	if (error instanceof ApiValidationError) {
		return error.issues.join(' ')
	}
	if (error instanceof ApiError) {
		return error.messages.join(' ')
	}
	if (error instanceof Error && error.message) {
		return error.message
	}
	return 'Не удалось выполнить запрос. Попробуйте позже.'
}
