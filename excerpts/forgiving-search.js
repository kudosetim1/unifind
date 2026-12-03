// Excerpt from UniFind (private repository), shared for portfolio review.
// © 2026 Kudos Etim. All rights reserved. Not licensed for reuse.

// Finds buildings by name or nickname. Forgiving about case, spacing and punctuation,
// so "nedu up", "NEDU-UP" and "Nedu  Up" all find the New Education Block.

const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // drop accents
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

// Higher score = better match. 0 = no match.
function scoreText(text, q, tokens) {
  const t = normalize(text)
  if (!t) return 0
  if (t === q) return 100
  if (t.startsWith(q)) return 80
  const words = t.split(' ')
  if (words.some((w) => w.startsWith(q))) return 60
  if (t.includes(q)) return 40
  // Every typed word starts some word here, e.g. "sci edu" → "Science Education".
  if (tokens.every((tok) => words.some((w) => w.startsWith(tok)))) return 30
  return 0
}

export function searchBuildings(buildings, query) {
  const q = normalize(query)
  if (!q) return []
  const tokens = q.split(' ')

  const results = []
  for (const b of buildings) {
    let best = { score: scoreText(b.name, q, tokens), matched: null }
    for (const nick of b.nicknames) {
      // Nicknames rank just below an equally good name match.
      const s = scoreText(nick, q, tokens) - 1
      if (s > best.score) best = { score: s, matched: nick }
    }
    // Last resort: all words appear somewhere across name, nicknames and type.
    if (best.score <= 0) {
      const all = normalize([b.name, ...b.nicknames, b.category].join(' ')).split(' ')
      if (tokens.every((tok) => all.some((w) => w.startsWith(tok)))) best = { score: 10, matched: null }
    }
    if (best.score > 0) results.push({ building: b, score: best.score, matchedNickname: best.matched })
  }

  return results.sort((a, b) => b.score - a.score || a.building.name.localeCompare(b.building.name))
}

// Splits text into [before, match, after] for bold/green highlighting; null if no direct match.
export function highlightParts(text, query) {
  const q = query.trim().toLowerCase()
  if (!q) return null
  const i = text.toLowerCase().indexOf(q)
  if (i < 0) return null
  return [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)]
}
