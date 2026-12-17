'use client'

import './globals.css'

import { ServerErrorScreen } from '@/components/errors/server-error-screen'

import { geistMono, geistSans } from './fonts'

export default function GlobalError({
	error,
	retry,
}: {
	error: unknown
	retry: () => void
}) {
	return (
		<html
			lang='ru'
			suppressHydrationWarning
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<head>
				<title>Ошибка сервера — beauty-crm</title>
				<script
					dangerouslySetInnerHTML={{
						__html: `(function(){try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`,
					}}
				/>
			</head>
			<body className='flex min-h-full flex-col'>
				<ServerErrorScreen error={error} retry={retry} />
			</body>
		</html>
	)
}
