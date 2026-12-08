function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function rightTriangle(a, b) {
  return `<svg class="fig" viewBox="0 0 280 190" role="img" aria-label="직각삼각형">
    <polygon points="36,156 228,156 36,40" fill="rgba(78,205,196,0.08)" stroke="#e6c27a" stroke-width="3"/>
    <polyline points="36,138 54,138 54,156" fill="none" stroke="#4ecdc4" stroke-width="2"/>
    <text x="118" y="178" fill="#f4f7f8" font-size="18" text-anchor="middle">${esc(a)}</text>
    <text x="18" y="104" fill="#f4f7f8" font-size="18">${esc(b)}</text>
    <text x="150" y="92" fill="#e6c27a" font-size="18">?</text>
  </svg>`
}

export function rectangle(w, h) {
  return `<svg class="fig" viewBox="0 0 280 180" role="img" aria-label="직사각형">
    <rect x="40" y="36" width="190" height="108" fill="rgba(78,205,196,0.08)" stroke="#e6c27a" stroke-width="3"/>
    <line x1="40" y1="36" x2="230" y2="144" stroke="#4ecdc4" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="135" y="166" fill="#f4f7f8" font-size="18" text-anchor="middle">가로 ${esc(w)}</text>
    <text x="248" y="96" fill="#f4f7f8" font-size="18">세로 ${esc(h)}</text>
  </svg>`
}

export function isosceles(vertex) {
  return `<svg class="fig" viewBox="0 0 280 190" role="img" aria-label="이등변삼각형">
    <polygon points="140,28 40,162 240,162" fill="rgba(78,205,196,0.08)" stroke="#e6c27a" stroke-width="3"/>
    <text x="140" y="22" fill="#e6c27a" font-size="18" text-anchor="middle">${esc(vertex)}°</text>
    <text x="78" y="150" fill="#4ecdc4" font-size="16">=</text>
    <text x="196" y="150" fill="#4ecdc4" font-size="16">=</text>
  </svg>`
}
