// The Fening mascot. It is decoration only: alt="" makes screen readers skip it,
// because the text next to it always says the same thing.
//
// Every pose has two pictures in public/mascots: one for light and one for dark
// mode. CSS shows the right one, and loading="lazy" means the browser does not
// download the hidden one.
//
// It wiggles when the mouse is over it and jumps when it is clicked or tapped.
import { useState } from 'react'

export type MascotPose = 'wave' | 'peek' | 'list' | 'idea' | 'thinking' | 'success' | 'detective'

type MascotProps = {
  pose: MascotPose
  className?: string // the size, for example "h-32"
  float?: boolean // moves slowly up and down, for the big one on the home page
}

function Mascot({ pose, className = 'h-28', float = false }: MascotProps) {
  const [jumping, setJumping] = useState(false)
  const picture = 'h-full w-auto max-w-none'

  return (
    // three layers, because one element can run only one of these animations at a time
    <span aria-hidden="true" className={`block w-fit shrink-0 select-none ${float ? 'animate-float' : ''} ${className}`}>
      <span
        className={`block h-full origin-bottom ${jumping ? 'animate-jump' : ''}`}
        onClick={() => setJumping(true)}
        onAnimationEnd={(event) => {
          // the wiggle inside also reports its end; only the jump counts here
          if (event.target === event.currentTarget) setJumping(false)
        }}
      >
        <span className="block h-full origin-bottom hover:animate-wiggle">
          <img src={`/mascots/${pose}.webp`} alt="" loading="lazy" draggable={false} className={`${picture} dark:hidden`} />
          <img src={`/mascots/${pose}-dark.webp`} alt="" loading="lazy" draggable={false} className={`${picture} hidden dark:block`} />
        </span>
      </span>
    </span>
  )
}

export default Mascot
