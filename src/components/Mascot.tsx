import { useState } from 'react'

export type MascotPose = 'wave' | 'peek' | 'list' | 'idea' | 'thinking' | 'success' | 'detective'

type MascotProps = {
  pose: MascotPose
  className?: string
  float?: boolean
}

function Mascot({ pose, className = 'h-28', float = false }: MascotProps) {
  const [jumping, setJumping] = useState(false)
  const picture = 'h-full w-auto max-w-none'

  return (
    <span aria-hidden="true" className={`block w-fit shrink-0 select-none ${float ? 'animate-float' : ''} ${className}`}>
      <span
        className={`block h-full origin-bottom ${jumping ? 'animate-jump' : ''}`}
        onClick={() => setJumping(true)}
        onAnimationEnd={(event) => {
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
