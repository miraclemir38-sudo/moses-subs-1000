function hasBatchim(word) {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return false
  return code % 28 !== 0
}

function applyReplace(text, step) {
  const flags = step.flags?.includes('g') ? step.flags : `${step.flags || ''}g`
  return text.replace(new RegExp(step.pattern, flags), step.replace)
}

function applyUnitSuffix(text, step) {
  const units = [...step.units].sort((left, right) => right.length - left.length)
  const pattern = new RegExp(
    `(${step.numbers})\\s*(${units.join('|')})(?!이?니까)(?=[^\\uac00-\\ud7a3]|$)`,
    'g',
  )
  return text.replace(pattern, (full, num, unit) => {
    const suffix = hasBatchim(unit) ? step.withBatchim : step.withoutBatchim
    const spaced = /[가-힣]/.test(num)
    return spaced ? `${num} ${unit}${suffix}` : `${num}${unit}${suffix}`
  })
}

export function applyTtsRules(text, rules) {
  let next = String(text ?? '')
  for (const step of rules?.steps || []) {
    if (step.type === 'replace') next = applyReplace(next, step)
    else if (step.type === 'unitSuffix') next = applyUnitSuffix(next, step)
  }
  return next
}
