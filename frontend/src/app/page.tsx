import type { Metadata } from 'next'

import { LandingAudience } from '@/components/landing/audience/landing-audience'
import { LandingCta } from '@/components/landing/cta/landing-cta'
import { LandingFaq } from '@/components/landing/faq/landing-faq'
import { LandingFooter } from '@/components/landing/footer/landing-footer'
import { LandingHeader } from '@/components/landing/header/landing-header'
import { LandingHero } from '@/components/landing/hero/landing-hero'
import { LandingHowItWorks } from '@/components/landing/how-it-works/landing-how-it-works'
import { LandingModules } from '@/components/landing/modules/landing-modules'
import { LandingMotion } from '@/components/landing/shared/landing-motion'

export const metadata: Metadata = {
	title: 'beauty-crm — модульная автоматизация для бьюти-салона',
	description:
		'Модульная автоматизация для бьюти-салона: онлайн-запись и расписание уже сейчас, оповещения и новые сценарии — по мере подключения модулей.',
}

export default function Home() {
	return (
		<div className='flex min-h-screen flex-col bg-background'>
			<LandingHeader />
			<main className='flex-1'>
				<LandingHero />
				<LandingModules />
				<LandingAudience />
				<LandingHowItWorks />
				<LandingCta />
				<LandingFaq />
			</main>
			<LandingFooter />
			<LandingMotion />
		</div>
	)
}
