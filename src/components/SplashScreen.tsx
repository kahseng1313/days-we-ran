import { useEffect, useState } from 'react'

interface SplashScreenProps {
  onFinish: () => void
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setLeaving(true)
    }, 1850)

    const doneTimer = window.setTimeout(() => {
      onFinish()
    }, 2350)

    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
    }
  }, [onFinish])

  const handleSkip = () => {
    if (leaving) return
    setLeaving(true)
    window.setTimeout(onFinish, 360)
  }

  return (
    <div
      className={`splash-screen ${leaving ? 'leaving' : ''}`}
      onClick={handleSkip}
      role="presentation"
      aria-label="品牌启动动画"
    >
      <div className="splash-center">
        {/* Animated signature brand curve */}
        <svg
          className="splash-mark"
          viewBox="0 0 180 110"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Horizon baseline */}
          <line
            className="splash-horizon"
            x1="20"
            y1="86"
            x2="160"
            y2="86"
            stroke="#CBC4B6"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Track curve drawing */}
          <path
            className="splash-path"
            d="M28 70 C58 68, 70 38, 92 38 C114 38, 124 22, 152 20"
            stroke="#3D5242"
            strokeWidth="4.2"
            strokeLinecap="round"
            pathLength="100"
          />

          {/* Start dot */}
          <circle
            className="splash-dot-start"
            cx="28"
            cy="70"
            r="4.8"
            fill="#F6F3ED"
            stroke="#3D5242"
            strokeWidth="2.8"
          />

          {/* End dot ripple */}
          <circle
            className="splash-dot-ripple"
            cx="152"
            cy="20"
            r="5"
            stroke="#A46148"
            strokeWidth="1.5"
            fill="none"
          />

          {/* End dot */}
          <circle
            className="splash-dot-end"
            cx="152"
            cy="20"
            r="4.8"
            fill="#3D5242"
          />
        </svg>

        {/* Brand wordmark */}
        <div className="splash-wordmark">
          <div className="splash-cn">我们跑过的日子</div>
          <div className="splash-en">days we ran</div>
        </div>
      </div>

      <div className="splash-hint">轻触跳过</div>
    </div>
  )
}
