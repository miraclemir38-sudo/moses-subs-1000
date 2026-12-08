import { allTypes, getUnit, generateType } from './catalog.js'
import { hashString, rngFrom, seoulDate } from './rng.js'

export function levelFor(levels, unitId, typeId) {
  return levels?.[`${unitId}/${typeId}`] || 'mid'
}

export function dailyProblem({ date, unitId, attempt = 0, level = 'mid' }) {
  const unit = getUnit(unitId)
  if (!unit) throw new Error(`없는 단원 ${unitId}`)
  const typeIndex = hashString(`${date}|${unitId}`) % unit.types.length
  const type = { ...unit.types[typeIndex], unitId: unit.id, unitName: unit.name }
  const problem = generateType(type, rngFrom(`${date}|${unitId}|${type.id}|${attempt}|${level}`), level)
  return { ...problem, date, attempt }
}

export function practiceProblem(unitId, typeId, level = 'mid') {
  const unit = getUnit(unitId)
  const found = unit?.types.find((type) => type.id === typeId)
  if (!found) return null
  const type = { ...found, unitId: unit.id, unitName: unit.name }
  return generateType(type, rngFrom(`practice|${Date.now()}|${Math.random()}`), level)
}

export function todayDate(now) {
  return seoulDate(now)
}

export function catalogLines() {
  return allTypes().map((type) => `${type.unitName} / ${type.name} (${type.id})`)
}
