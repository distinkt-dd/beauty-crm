import {
	ApiError,
	ApiValidationError,
	api,
	type ApiClient,
} from '@/lib/api'

import type {
	AcceptInvitationPayload,
	InvitationInfo,
	JoinSalonPayload,
	SetupProfilePayload,
	UpdateProfilePayload,
	UserProfile,
} from './types'
import {
	parseAcceptInvitationBody,
	parseJoinSalonBody,
	parseSetupProfileBody,
	parseUpdateProfileBody,
	validateInvitationInfo,
	validateProfile,
} from './validation'

function createImageFormData(file: File): FormData {
	const formData = new FormData()
	formData.append('file', file)
	return formData
}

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
		uploadAvatar(file: File) {
			return client.postForm<UserProfile>(
				'/profile/avatar',
				createImageFormData(file),
				{ validateResponse: validateProfile },
			)
		},
		deleteAvatar() {
			return client.delete<UserProfile>('/profile/avatar', {
				validateResponse: validateProfile,
			})
		},
		addShowcasePhoto(file: File) {
			return client.postForm<UserProfile>(
				'/profile/showcase',
				createImageFormData(file),
				{ validateResponse: validateProfile },
			)
		},
		deleteShowcasePhoto(photoId: string) {
			return client.delete<UserProfile>(
				`/profile/showcase/${encodeURIComponent(photoId)}`,
				{ validateResponse: validateProfile },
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
		getInvitationByToken(token: string) {
			return client.get<InvitationInfo>(
				`/invitations/${encodeURIComponent(token)}`,
				{
					validateResponse: validateInvitationInfo,
				},
			)
		},
		acceptInvitationByToken(
			token: string,
			payload: AcceptInvitationPayload = {},
		) {
			return client.post<UserProfile, AcceptInvitationPayload>(
				`/invitations/${encodeURIComponent(token)}/accept`,
				payload,
				{
					validateBody: parseAcceptInvitationBody,
					validateResponse: validateProfile,
				},
			)
		},
		declineInvitationByToken(token: string) {
			return client.post<UserProfile, Record<string, never>>(
				`/invitations/${encodeURIComponent(token)}/decline`,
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
