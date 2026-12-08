import { h1a } from './h1a.js'
import { h1b } from './h1b.js'
import { m1a } from './m1a.js'
import { m1b } from './m1b.js'
import { m2a } from './m2a.js'
import { m2b } from './m2b.js'
import { m3a } from './m3a.js'
import { m3b } from './m3b.js'

export const ALL_ITEMS = [...m1a, ...m1b, ...m2a, ...m2b, ...m3a, ...m3b, ...h1a, ...h1b]

export function itemsFor(grade, track) {
  return ALL_ITEMS.filter((item) => item.grade === grade && item.track === track)
}
