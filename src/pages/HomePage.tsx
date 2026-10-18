import HeroSection from '../components/home/HeroSection'
import AboutSection from '../components/home/AboutSection'
import CareHighlights from '../components/home/CareHighlights'
import CTASection from '../components/home/CTASection'
import Reveal from '../components/ui/Reveal'

export default function HomePage() {
  return (
    <>
      <HeroSection />

      <Reveal as="section">
        <AboutSection />
      </Reveal>

      <Reveal as="section" delay={80}>
        <CareHighlights />
      </Reveal>

      <Reveal as="section" delay={80}>
        <CTASection />
      </Reveal>
    </>
  )
}
