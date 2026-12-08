// 口算闪卡的纯规则：段位定义、出题、合格判定、升段推算。
// 前端 MathView 用它出题，服务端 routes.js 用它做合格/升段判定，tests/math.test.mjs 直接 import。
// 规则的取舍理由见 docs/adr/0008-math-promotion-and-round-records.md。

export const QUESTION_COUNT = 20
export const PASS_COUNT = 18 // 合格局：答对 ≥ 18/20
export const PROMOTE_STREAK = 3 // 最高段连续 3 局合格升段
export const MAX_STAGE = 5
// 每局「有区分度」的题的最低占比。均匀随机会让正确率虚高，升段判定跟着失效
export const HARD_RATIO = 0.4

export const STAGES = [
  { id: 1, name: '20 以内加减', hint: '进位退位也算' },
  { id: 2, name: '100 以内加减', hint: '结果不超过 100' },
  { id: 3, name: '乘法口诀', hint: '全表 1 到 9' },
  { id: 4, name: '表内除法', hint: '用口诀求商' },
  { id: 5, name: '两位数乘除', hint: '两位 × 一位 · 整除的两位 ÷ 一位' },
]

const randInt = (min, max, rand) => min + Math.floor(rand() * (max - min + 1))
const carryAdd = (a, b) => (a % 10) + (b % 10) >= 10
const borrowSub = (a, b) => a % 10 < b % 10

// 生成一道题；不合要求（超范围/难度不符）返回 null，调用方重试。
// 难度口径：段 1/2 进位加或退位减、段 3 两边都 ≥6、段 4 除数商都 ≥6、段 5 积 ≥100 或商两位数
function genOne(stage, wantHard, rand) {
  if (stage === 1 || stage === 2) {
    const hi = stage === 1 ? 19 : 99
    const cap = stage === 1 ? 20 : 100
    const a = randInt(2, hi, rand)
    const b = randInt(1, hi, rand)
    if (rand() < 0.5) {
      if (a + b > cap) return null
      if (wantHard !== carryAdd(a, b)) return null
      return { a, b, op: '+', answer: a + b }
    }
    const x = Math.max(a, b)
    const y = Math.min(a, b)
    if (wantHard !== borrowSub(x, y)) return null
    return { a: x, b: y, op: '-', answer: x - y }
  }
  if (stage === 3) {
    const a = randInt(2, 9, rand)
    const b = randInt(2, 9, rand)
    if (wantHard !== (a >= 6 && b >= 6)) return null
    return { a, b, op: '×', answer: a * b }
  }
  if (stage === 4) {
    const d = randInt(2, 9, rand)
    const q = randInt(2, 9, rand)
    if (wantHard !== (d >= 6 && q >= 6)) return null
    return { a: d * q, b: d, op: '÷', answer: q }
  }
  // 段位 5：只出整除，有余数除法是段位 6 候选（要改输入形态，见 DESIGN 六期）
  if (rand() < 0.5) {
    const a = randInt(12, 99, rand)
    const b = randInt(2, 9, rand)
    if (wantHard !== (a * b >= 100)) return null
    return { a, b, op: '×', answer: a * b }
  }
  const d = randInt(2, 9, rand)
  const q = randInt(Math.ceil(12 / d), Math.floor(99 / d), rand)
  if (wantHard !== (q >= 10)) return null
  return { a: d * q, b: d, op: '÷', answer: q }
}

// 一局 20 题：按比例混难度，同局去重
export function genRound(stage, rand = Math.random) {
  const questions = []
  const seen = new Set()
  // 段 3 收 50%：口诀题的「会与不会」差距比加减大，混少了段位判定会抖
  const hardRatio = stage === 3 ? 0.5 : HARD_RATIO
  let attempts = 0
  while (questions.length < QUESTION_COUNT) {
    if (++attempts > 3000) throw new Error(`段位 ${stage} 出题空间太小，凑不齐 ${QUESTION_COUNT} 道不重复的题`)
    const wantHard = rand() < hardRatio
    for (let tries = 0; tries < 15; tries++) {
      const q = genOne(stage, wantHard, rand)
      if (!q) continue
      const key = `${q.a}${q.op}${q.b}`
      if (seen.has(key)) continue
      seen.add(key)
      questions.push({ ...q, text: `${q.a} ${q.op} ${q.b} =` })
      break
    }
  }
  return questions
}

export function isQualified(correct, total = QUESTION_COUNT) {
  return correct >= Math.min(PASS_COUNT, total)
}

// 从一局一行的记录推算段位状态：升段只数「以最高段玩的连续合格局」，
// 低段的热身局不打断计数，同段的非合格局清零，半途退出的局（completed=0）完全不计。
export function computeMathState(rows) {
  let maxStage = 1
  let streak = 0
  for (const r of rows) {
    if (!r.completed || r.stage !== maxStage) continue
    if (r.correct >= PASS_COUNT) {
      streak++
      if (streak >= PROMOTE_STREAK && maxStage < MAX_STAGE) {
        maxStage++
        streak = 0
      }
    } else {
      streak = 0
    }
  }
  return { maxStage, streak }
}
