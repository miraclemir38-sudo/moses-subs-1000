import { unit as rational } from './units/rational.js'
import { unit as exponents } from './units/exponents.js'
import { unit as polynomials } from './units/polynomials.js'
import { unit as inequality } from './units/inequality.js'
import { unit as system } from './units/system.js'
import { unit as linear } from './units/linear.js'
import { unit as triangle } from './units/triangle.js'
import { unit as quad } from './units/quad.js'
import { unit as similarity } from './units/similarity.js'
import { unit as pythagoras } from './units/pythagoras.js'
import { unit as probability } from './units/probability.js'
import { gradeUnits } from './units/grades.js'

export const grades = [
  { id: 'm1', name: '중1' },
  { id: 'm2', name: '중2' },
  { id: 'm3', name: '중3' },
  { id: 'h1', name: '고1' },
]

const units = [rational, exponents, polynomials, inequality, system, linear, triangle, quad, similarity, pythagoras, probability, ...gradeUnits]

export function listUnits(gradeId = 'm2') {
  return units.filter((unit) => unit.grade === gradeId)
}

export function getUnit(unitId) {
  return units.find((unit) => unit.id === unitId) || null
}

export function getType(unitId, typeId) {
  const unit = getUnit(unitId)
  return unit?.types.find((type) => type.id === typeId) || null
}

export function allTypes() {
  return units.flatMap((unit) =>
    unit.types.map((type) => ({
      ...type,
      unitId: unit.id,
      unitName: unit.name,
      grade: unit.grade,
      semester: unit.semester,
    })),
  )
}

export function generateType(type, rng, level) {
  return type.generate(rng, level, {
    rng,
    level,
    unitId: type.unitId,
    unitName: type.unitName,
  })
}
