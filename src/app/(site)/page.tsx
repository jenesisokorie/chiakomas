import { About } from '@/components/sections/About'
import { Contact } from '@/components/sections/Contact'
import { FeedPreview } from '@/components/sections/FeedPreview'
import { Hero } from '@/components/sections/Hero'
import { Music } from '@/components/sections/Music'
import { Stories } from '@/components/sections/Stories'

export const dynamic = 'force-dynamic'

export default function Home(): React.JSX.Element {
  return (
    <main id="main-content" className="flex-1">
      <Hero />
      <About />
      <Stories />
      <Music />
      <FeedPreview />
      <Contact />
    </main>
  )
}
