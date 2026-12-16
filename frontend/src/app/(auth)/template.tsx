export default function AuthTemplate({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<div className='animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none'>
			{children}
		</div>
	)
}
