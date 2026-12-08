import { speakLines } from './tts.js'
import { LEVEL_NAME } from './levels.js'

function fill(template, map) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => map[key] ?? '')
}

export function narrationScript(problem, rules) {
  return speakLines(problem.speech, rules)
}

export function scriptMarkdown(problem, rules) {
  const lines = narrationScript(problem, rules)
  const body = lines.map((line, index) => `${index + 1}. ${line}`).join('\n')
  return `# 풀이 영상 나레이션 대본

- 단원: ${problem.unitName}
- 유형: ${problem.typeName}
- 난이도: ${LEVEL_NAME[problem.level] || problem.level}

## 문제

${problem.stemText}

## 대본

${body}
`
}

export function buildShorts(problem, rules) {
  const spoken = narrationScript(problem, rules)
  const hookLine = spoken[0] || problem.hook
  const body = spoken.slice(1)
  const usable = body.length ? body : [hookLine]
  const span = Math.min(32, Math.max(12, usable.length * 4))
  const scenes = [
    {
      start: 0,
      end: 3,
      role: 'hook',
      visual: problem.visual,
      caption: problem.hook,
      narration: hookLine,
    },
  ]
  let cursor = 3
  usable.forEach((line, index) => {
    const end = index === usable.length - 1 ? 3 + span : cursor + span / usable.length
    const rounded = Math.round(end * 10) / 10
    scenes.push({
      start: Math.round(cursor * 10) / 10,
      end: rounded,
      role: index === usable.length - 1 ? 'answer' : 'solve',
      visual: index === usable.length - 1 ? `정답 ${problem.answer}` : problem.visual,
      caption: problem.caption,
      narration: line,
    })
    cursor = rounded
  })
  return {
    seconds: scenes[scenes.length - 1].end,
    hook: problem.hook,
    scenes,
  }
}

export function shortsMarkdown(problem, rules) {
  const board = buildShorts(problem, rules)
  const scenes = board.scenes
    .map((scene) =>
      [
        `### ${scene.start}초–${scene.end}초${scene.role === 'hook' ? ' · 후킹' : ''}`,
        `- 화면: ${scene.visual}`,
        `- 자막: ${scene.caption}`,
        `- 나레이션: ${scene.narration}`,
      ].join('\n'),
    )
    .join('\n\n')
  return `# 쇼츠·릴스 구성안

- 길이: ${board.seconds}초
- 첫 3초 후킹: ${board.hook}

${scenes}
`
}

export function buildCaptions(problem, academy) {
  const map = {
    hook: problem.hook,
    unit: problem.unitName,
    type: problem.typeName,
    answer: problem.answer,
    placeLine: academy.placeLine,
    channelName: academy.channelName,
    academyName: academy.academyName,
    region: academy.region,
    tags: '',
  }
  return {
    place: fill(academy.placeTemplate, { ...map, tags: academy.placeHashtags.join(' ') }),
    youtube: fill(academy.youtubeTemplate, { ...map, tags: academy.youtubeHashtags.join(' ') }),
  }
}

export function captionsMarkdown(problem, academy) {
  const captions = buildCaptions(problem, academy)
  return `# 게시 문구

## 인스타·당근·네이버 플레이스

${captions.place}

## 유튜브 쇼츠

${captions.youtube}
`
}
