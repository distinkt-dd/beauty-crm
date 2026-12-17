import {
	ApiError,
	ApiValidationError,
	api,
	type ApiClient,
} from '@/lib/api'

import type {
	JoinSalonPayload,
	SetupProfilePayload,
	UpdateProfilePayload,
	UserProfile,
} from './types'
import {
	parseJoinSalonBody,
	parseSetupProfileBody,
	parseUpdateProfileBody,
	validateProfile,
} from './validation'

export function createProfileApi(client: ApiClient = api) {
	return {
		get() {
			return client.get<UserProfile>('/profile', {
				validateResponse: validateProfile,
			})
		},
		setup(payload: SetupProfilePayload) {
			return client.post<UserProfile, SetupProfilePayload>(
				'/profile/setup',
				payload,
				{
					validateBody: parseSetupProfileBody,
					validateResponse: validateProfile,
				},
			)
		},
		update(payload: UpdateProfilePayload) {
			return client.patch<UserProfile, UpdateProfilePayload>(
				'/profile',
				payload,
				{
					validateBody: parseUpdateProfileBody,
					validateResponse: validateProfile,
				},
			)
		},
		requestJoinSalon(payload: JoinSalonPayload) {
			return client.post<UserProfile, JoinSalonPayload>(
				'/profile/join-request',
				payload,
				{
					validateBody: parseJoinSalonBody,
					validateResponse: validateProfile,
				},
			)
		},
		cancelJoinRequest() {
			return client.delete<UserProfile>('/profile/join-request', {
				validateResponse: validateProfile,
			})
		},
		acceptInvitation(invitationId: string) {
			return client.post<UserProfile, Record<string, never>>(
				`/profile/invitations/${encodeURIComponent(invitationId)}/accept`,
				{},
				{
					validateResponse: validateProfile,
				},
			)
		},
		declineInvitation(invitationId: string) {
			return client.post<UserProfile, Record<string, never>>(
				`/profile/invitations/${encodeURIComponent(invitationId)}/decline`,
				{},
				{
					validateResponse: validateProfile,
				},
			)
		},
	}
}

export const profileApi = createProfileApi()

export function getProfileErrorMessage(error: unknown): string {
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
