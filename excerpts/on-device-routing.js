// Excerpt from UniFind (private repository), shared for portfolio review.
// © 2026 Kudos Etim. All rights reserved. Not licensed for reuse.

// Finds the shortest walk or drive along campus roads and paths, entirely on the phone.
// The road network comes from OpenStreetMap (see scripts/build-campus-network.mjs).

import network from '../data/campus-network.json'
import { distance, nearestOnSegment } from './geo.js'

export const WALK_METRES_PER_MIN = 75 // about 4.5 km/h, an easy walking pace
const DRIVE_METRES_PER_MIN = 333 // about 20 km/h: campus roads, speed bumps, people crossing
const PARK_MINUTES = 1 // finding a spot and getting out of the car
const MAX_ROAD_GAP = 150 // metres: further than this from a road, there's no drive option

// The area routes cover: Town Campus plus the roads just around it.
const AREA = { west: 7.9205, south: 5.0345, east: 7.9295, north: 5.048 }

export const isOnCampus = ([lng, lat]) =>
  lng > AREA.west && lng < AREA.east && lat > AREA.south && lat < AREA.north

export const walkMinutes = (metres) => Math.max(1, Math.round(metres / WALK_METRES_PER_MIN))
const driveMinutes = (metres) => Math.max(1, Math.round(metres / DRIVE_METRES_PER_MIN))

// Roads and paths in use: OpenStreetMap's, plus paths drawn in the map editor and approved.
let current = network
const JOIN = 25 // metres: a drawn path's end this close to a road joins it

/**
 * Adds approved paths from the database ({ id, kind, geometry: LineString }) to routing.
 * Each end of a path is joined to the nearest road point if it's close enough.
 */
export function setDrawnPaths(paths) {
  const nodes = [...network.nodes]
  const ways = [...network.ways]
  const nearestBase = (p) => {
    let best = -1
    let bestD = JOIN
    for (let i = 0; i < network.nodes.length; i++) {
      const d = distance(p, network.nodes[i])
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    return best
  }
  for (const path of paths) {
    const coords = path.geometry?.type === 'LineString' ? path.geometry.coordinates : null
    if (!coords || coords.length < 2) continue
    const ids = coords.map((p) => nodes.push(p) - 1)
    const way = { p: ids, n: path.name || undefined }
    if (path.kind !== 'road') way.c = 0 // walking only
    ways.push(way)
    for (const end of [ids[0], ids[ids.length - 1]]) {
      const join = nearestBase(nodes[end])
      if (join >= 0) ways.push({ p: [end, join], ...(path.kind !== 'road' ? { c: 0 } : {}) })
    }
  }
  current = { ...network, nodes, ways }
  drawn = paths.filter((p) => p.geometry?.type === 'LineString')
  for (const k of Object.keys(graphs)) delete graphs[k] // rebuild on next use
}

let drawn = []
// The approved drawn paths as map shapes (the public map draws them as footpaths).
export const drawnPathsGeoJSON = () => ({
  type: 'FeatureCollection',
  features: drawn.map((p) => ({ type: 'Feature', properties: { kind: p.kind, name: p.name ?? '', ...(p.style?.color ? { color: p.style.color } : {}) }, geometry: p.geometry })),
})

// One graph per way of travelling, built on first use: which points connect, and how far apart.
const graphs = {}
function getGraph(mode) {
  if (graphs[mode]) return graphs[mode]
  const { nodes, ways } = current
  const links = nodes.map(() => [])
  const segments = []
  for (const w of ways) {
    if (mode === 'walk' ? w.w === 0 : w.c === 0) continue
    // Walkers ignore one-way signs; drivers follow them.
    const oneway = mode === 'drive' ? w.o || 0 : 0
    for (let i = 1; i < w.p.length; i++) {
      const a = w.p[i - 1]
      const b = w.p[i]
      if (a === b) continue
      const d = distance(nodes[a], nodes[b])
      if (oneway !== -1) links[a].push([b, d])
      if (oneway !== 1) links[b].push([a, d])
      segments.push([a, b, oneway])
    }
  }
  graphs[mode] = { nodes, links, segments }
  return graphs[mode]
}

// Joins a point (a building, or the student) onto the nearest road or path.
function snap(p, mode) {
  const { nodes, segments } = getGraph(mode)
  let best = null
  for (const [a, b, oneway] of segments) {
    const hit = nearestOnSegment(p, nodes[a], nodes[b])
    if (!best || hit.d < best.d) best = { a, b, oneway, ...hit }
  }
  const A = nodes[best.a]
  const B = nodes[best.b]
  best.point = [A[0] + best.t * (B[0] - A[0]), A[1] + best.t * (B[1] - A[1])]
  return best
}

// Ways off the snapped point onto the network, respecting one-way roads when driving.
const exits = (s, nodes) => [
  ...(s.oneway === 1 ? [] : [[s.a, distance(s.point, nodes[s.a])]]),
  ...(s.oneway === -1 ? [] : [[s.b, distance(s.point, nodes[s.b])]]),
]
const entries = (e, nodes) => [
  ...(e.oneway === -1 ? [] : [[e.a, distance(nodes[e.a], e.point)]]),
  ...(e.oneway === 1 ? [] : [[e.b, distance(nodes[e.b], e.point)]]),
]

// Shortest distances from the start to every junction (Dijkstra's method).
function shortestFrom(start, mode) {
  const { nodes, links } = getGraph(mode)
  const dist = new Float64Array(nodes.length).fill(Infinity)
  const prev = new Int32Array(nodes.length).fill(-1)
  const heap = []
  const push = (d, n) => {
    heap.push([d, n])
    for (let i = heap.length - 1; i > 0; ) {
      const p = (i - 1) >> 1
      if (heap[p][0] <= heap[i][0]) break
      ;[heap[p], heap[i]] = [heap[i], heap[p]]
      i = p
    }
  }
  const pop = () => {
    const top = heap[0]
    const last = heap.pop()
    if (heap.length) {
      heap[0] = last
      for (let i = 0; ; ) {
        const l = 2 * i + 1
        const r = l + 1
        let s = i
        if (l < heap.length && heap[l][0] < heap[s][0]) s = l
        if (r < heap.length && heap[r][0] < heap[s][0]) s = r
        if (s === i) break
        ;[heap[s], heap[i]] = [heap[i], heap[s]]
        i = s
      }
    }
    return top
  }

  for (const [n, d] of exits(start, nodes)) {
    if (d < dist[n]) {
      dist[n] = d
      push(d, n)
    }
  }
  while (heap.length) {
    const [d, n] = pop()
    if (d > dist[n]) continue
    for (const [m, w] of links[n]) {
      if (d + w < dist[m]) {
        dist[m] = d + w
        prev[m] = n
        push(d + w, m)
      }
    }
  }
  return { dist, prev }
}

// Best way to finish: which end of the destination's road segment to arrive from.
function arrive(end, dist, nodes) {
  let best = { node: -1, d: Infinity }
  for (const [n, d] of entries(end, nodes)) if (dist[n] + d < best.d) best = { node: n, d: dist[n] + d }
  return best
}

/**
 * Route between two [lng, lat] points, walking or driving.
 * Returns { coords: the line to draw, distance: metres, joinTo, roadGap } or null.
 * roadGap = how far the destination is from the nearest usable road or path.
 */
export function findRoute(from, to, mode = 'walk') {
  const { nodes } = getGraph(mode)
  const start = snap(from, mode)
  const end = snap(to, mode)
  const { dist, prev } = shortestFrom(start, mode)
  let { node, d } = arrive(end, dist, nodes)
  let path

  // Both ends on the same stretch of road (and allowed in that direction): just go along it.
  const sameSegment =
    (start.a === end.a && start.b === end.b) || (start.a === end.b && start.b === end.a)
  const forwardOk = !start.oneway || (start.oneway === 1 ? end.t >= start.t : end.t <= start.t)
  if (sameSegment && forwardOk && distance(start.point, end.point) <= d) {
    d = distance(start.point, end.point)
    path = [start.point, end.point]
  } else {
    if (!Number.isFinite(d)) return null
    const chain = []
    for (let n = node; n !== -1; n = prev[n]) chain.push(nodes[n])
    path = [start.point, ...chain.reverse(), end.point]
  }

  const coords = [from, ...path, to].filter(
    (p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1],
  )
  return { coords, distance: d + start.d + end.d, joinTo: end.point, roadGap: end.d, startGap: start.d }
}

// Walking distance in metres from one point to each place, keyed by place id.
export function walkDistances(from, places) {
  const { nodes } = getGraph('walk')
  const start = snap(from, 'walk')
  const { dist } = shortestFrom(start, 'walk')
  const out = {}
  for (const b of places) {
    const end = snap([b.lng, b.lat], 'walk')
    out[b.id] = arrive(end, dist, nodes).d + start.d + end.d
  }
  return out
}

/**
 * Driving trip: drive to the car park or drop-off nearest the destination, then walk the rest.
 * `parkings` = places where a car can stop. Returns null when there's no road to drive on.
 * { drive: route, walk: route | null, parking, minutes, distance }
 */
export function driveTrip(from, to, parkings) {
  const target = [to.lng, to.lat]
  // Nearest stopping place by walking distance; with none mapped, stop at the road by the building.
  const stops = parkings
    .filter((p) => p.id !== to.id)
    .map((p) => ({ p, walk: findRoute([p.lng, p.lat], target, 'walk') }))
    .filter((s) => s.walk)
    .sort((x, y) => x.walk.distance - y.walk.distance)
  const stop = stops[0] && stops[0].walk.distance < 400 ? stops[0] : null

  const driveTo = stop ? [stop.p.lng, stop.p.lat] : target
  const drive = findRoute(from, driveTo, 'drive')
  if (!drive || drive.roadGap > MAX_ROAD_GAP || drive.startGap > MAX_ROAD_GAP) return null
  const onRoad = drive.distance - drive.roadGap - drive.startGap
  // Nothing to gain from driving a stretch this short.
  if (onRoad < 50) return null

  const walk = stop ? stop.walk : null
  const walkMetres = (walk ? walk.distance : drive.roadGap) + drive.startGap
  return {
    drive,
    walk,
    parking: stop ? stop.p : null,
    distance: drive.distance + (walk ? walk.distance : 0),
    walkMetres,
    minutes: driveMinutes(onRoad) + PARK_MINUTES + (walkMetres > 40 ? walkMinutes(walkMetres) : 0),
  }
}
