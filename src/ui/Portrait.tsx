import React, { useId, useState } from 'react'

type PortraitProps = { name: string; uri?: string | null }

const fill: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
  userSelect: 'none',
}

function isLocalPath(uri: string) {
  return !/^(?:[a-z][a-z0-9+.-]*:|[/\\]{2})/i.test(uri) && !/[\r\n\t]/.test(uri)
}

export function Portrait({ name, uri }: PortraitProps) {
  const path = uri?.trim()
  return path && isLocalPath(path) ? (
    <LocalImage key={path} name={name} path={path} />
  ) : (
    <WinterScene name={name} />
  )
}

function LocalImage({ name, path }: { name: string; path: string }) {
  const [unavailable, setUnavailable] = useState(false)
  if (unavailable) return <WinterScene name={name} />
  return (
    <img
      alt={name}
      src={path}
      draggable={false}
      onError={() => setUnavailable(true)}
      style={{ ...fill, objectFit: 'cover', objectPosition: '50% 25%' }}
    />
  )
}

// Original print for missing portraits. Keep the artwork independent of the UI theme.
const skies = [
  ['#353550', '#c27488', '#ffdbb0'],
  ['#252a49', '#627d9d', '#ffc7b6'],
  ['#343249', '#9c7ea2', '#ffcfb3'],
  ['#473147', '#db7c7b', '#fbd79b'],
]

function WinterScene({ name }: { name: string }) {
  const id = useId()
  const seed = Array.from(name).reduce((sum, c) => sum + c.charCodeAt(0), 0)
  const [night, dusk, dawn] = skies[seed % skies.length]
  return (
    <svg
      role="img"
      aria-label={'Портрет недоступен — ' + name}
      viewBox="0 0 400 500"
      preserveAspectRatio="xMidYMid slice"
      style={fill}
    >
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor={night} />
          <stop offset=".45" stopColor={dusk} />
          <stop offset=".62" stopColor={dawn} />
        </linearGradient>
        <pattern id={id + 'snow'} width="131" height="153" patternUnits="userSpaceOnUse">
          <path d="M37 10v7m-3-3.5h6M102 97v4m-2-2h4" stroke="#fff9ee" strokeWidth="1.2" />
          <path
            d="M16 59h.8M50 128h1M70 45h1M120 144h1M8 104h1M74 89h1"
            stroke="#fff9ee"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <circle cx="95" cy="27" r="2" fill="#fff9ee" opacity=".8" />
        </pattern>
        <g id={id + 'pine'}>
          <path d="M0 0l-7 32 4-3-11 25 6-4-10 26 6-3-13 25 23-8v13h4V90l22 9-13-28 7 4L7 48l6 5-9-24 4 3Z" />
          <path
            d="M0 0l-7 32 3-3-10 25 11-11-3 9 5-5 4 4-4-19 4 3-4-15 2 1ZM6 62l10 12-6-15-3 2-3-7ZM-7 60l-10 15 13-7-4 9 8-8Z"
            fill="#f3dbe0"
            opacity=".68"
          />
        </g>
      </defs>
      <rect width="400" height="500" fill={'url(#' + id + 'sky)'} />
      <circle cx="266" cy="179" r="73" fill="#fff4dd" opacity=".12" />
      <circle cx="266" cy="179" r="64" fill="#fff4dd" />
      <path
        d="M98 154l140-12-27 5 64 1ZM269 208l133-20v9ZM213 221l88-2-43 5-118 6ZM40 218l109-11-27 5 60 1Z"
        fill={dawn}
        opacity=".82"
      />
      <path d="M55 111l113-49-103 49-7 5ZM102 123l53-23-50 24Z" fill="#fff3ef" opacity=".8" />
      <path
        d="M-5 318L93 264l27-19 8-1 35-31 23-8 13 3 19-1 43 40 14 7 27 19 105 40v51H-5Z"
        fill="#635773"
      />
      <path
        d="M31 298l69-41 19-13 10-1 34-31 23-8 13 3 19-1 43 40 14 7 17 14-50-19 14 17-28-25-3 7-14-17 1 11-12-14-5 23-1-16-12 12 3-19-22 25 4-13-30 30 9-20-25 16 16-18-20 11 4-9Z"
        fill="#fff1ea"
      />
      <path d="M87 303l65-32-3 8 37-41-12 34 31-23 4 13 8-6 69 44-50-16 29 24Z" fill="#9d8096" />
      <path
        d="M0 243l23 13 14-2 7 11 13-2 15 16 30 7 57 37 30 4 80-24 27-21 41-3 63-28v249H0Z"
        fill="#514862"
      />
      <path d="M0 274l79 40 27-4 57 29 64-5 54-22 75-31 44 14v205H0Z" fill="#39364d" />
      <g fill="#29273e">
        <use href={'#' + id + 'pine'} transform="translate(0 75) scale(3.55)" />
        <use href={'#' + id + 'pine'} transform="translate(64 259) scale(1.25)" />
        <use href={'#' + id + 'pine'} transform="translate(372 221) scale(1.74)" />
        <use href={'#' + id + 'pine'} transform="translate(406 116) scale(2.7)" />
      </g>
      <path d="M0 384l88-31 63 17 130-12 70-18 49-3v163H0Z" fill="#b9aac6" />
      <path d="M0 396l45-12 56 1-3 7 117-1 87-24 23 2-101 28 126-8 50-8v119H0Z" fill="#f2dce4" />
      <path d="M0 432l111-10 42 13 112 8 135-39v96H0Z" fill="#8a80a5" />
      <path
        d="M-5 429l255 29 155-27M-5 455l255 29 155-27M34 417v88m77-77v79m220-70v70"
        stroke="#383248"
        strokeWidth="9"
        fill="none"
      />
      <path d="M-5 424l255 29 155-27" stroke="#fff4ee" strokeWidth="3" fill="none" />
      <path d="M131 500l16-78q5-23 34-36l18-13h34l27 20q15 9 20 38l16 69Z" fill="#292539" />
      <path
        d="M183 398q-19 1-27 24l-14 66 23-38 4 34 6-65 19-18Zm61 4 11 24 11 67 7-50-11-29Z"
        fill="#484057"
      />
      <path d="M179 363q-18-23-4-61t49-31q29 8 31 44l-6 32 8 12-10-7-4 17q-33 9-64-6Z" fill="#252137" />
      <path
        d="M169 331q0-60 46-61l13 3q17 7 22 19l-15-10 7 8-20-7q-25-4-42 23l4-16q-11 8-15 41Z"
        fill="#504459"
      />
      <path d="M250 291q11 17 4 46l6 15-10-6 2 18-10-11q9-36-3-55Z" fill="#fbb99c" />
      <path d="M196 386Q108 303 35 362l-16 2-18 19 36-9 4 8q51-37 118 10Z" fill="#a73854" />
      <path d="M29 375q43-52 144 9-84-33-126-8Z" fill="#e36672" />
      <path d="M175 354q32 16 73-3l11 6-4 9 6 6-6 15q-34 25-84 5l-7-13 7-7-2-13Z" fill="#c94560" />
      <path
        d="M172 364q34 15 79 0l-23 11 27-4-18 10 18-3q-29 20-73 7l21 8-30-4-7-11 9-5 24 3Z"
        fill="#802942"
      />
      <path d="M171 355q45 17 76-5l11 7q-21 12-67 4Z" fill="#ff9288" />
      <rect width="400" height="500" fill={'url(#' + id + 'snow)'} opacity=".82" />
    </svg>
  )
}
