// Excerpt from UniFind (private repository), shared for portfolio review.
// © 2026 Kudos Etim. All rights reserved. Not licensed for reuse.

import { useCallback, useEffect, useRef, useState } from 'react'

// While building: open the app with ?at=5.0390,7.9245 to pretend you're standing there.
function testLocation() {
  if (!import.meta.env.DEV) return null
  const at = new URLSearchParams(location.search).get('at')
  const [lat, lng] = (at || '').split(',').map(Number)
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lng, lat, accuracy: 15 } : null
}

/**
 * The student's position. Nothing is asked until start() is called (Directions or the
 * locate button), so the phone's "allow location?" prompt only appears when it's useful.
 * status: idle | asking | on | denied | unavailable
 */
export default function useLocation() {
  const [state, setState] = useState({ status: 'idle', coords: null })
  const watchId = useRef(null)

  const start = useCallback(() => {
    if (watchId.current !== null) return
    const fake = testLocation()
    if (fake) {
      watchId.current = 'test'
      setState({ status: 'on', coords: fake })
      return
    }
    if (!('geolocation' in navigator)) {
      setState({ status: 'unavailable', coords: null })
      return
    }
    setState((s) => ({ ...s, status: s.coords ? 'on' : 'asking' }))
    watchId.current = navigator.geolocation.watchPosition(
      (p) =>
        setState({
          status: 'on',
          coords: { lng: p.coords.longitude, lat: p.coords.latitude, accuracy: p.coords.accuracy },
        }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          navigator.geolocation.clearWatch(watchId.current)
          watchId.current = null
          setState({ status: 'denied', coords: null })
        } else {
          // No GPS fix yet (indoors, weak signal): keep trying, keep any last position.
          setState((s) => (s.coords ? s : { status: 'unavailable', coords: null }))
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    )
  }, [])

  useEffect(
    () => () => {
      if (typeof watchId.current === 'number') navigator.geolocation.clearWatch(watchId.current)
    },
    [],
  )

  return [state, start]
}
