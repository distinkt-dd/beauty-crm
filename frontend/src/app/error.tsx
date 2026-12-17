'use client'

import { ServerErrorScreen } from '@/components/errors/server-error-screen'

export default function ErrorPage({
	error,
	retry,
}: {
	error: unknown
	retry: () => void
}) {
	return <ServerErrorScreen error={error} retry={retry} />
}
