import { defineStore } from 'pinia'
import { api, kidToken, setKidToken } from './api.js'
import content from './assets/content.json'
import { BOARDS } from './catalog.mjs'

// 内容查找工具（内容是静态打包的）
export function useContent() {
  const boards = BOARDS.filter((b) => Array.isArray(content[b.itemsKey]))
  const itemsOfBoard = Object.fromEntries(boards.map((b) => [b.board, content[b.itemsKey] || []]))
  const groupsOfBoard = Object.fromEntries(boards.map((b) => [b.board, content[b.groupsKey] || []]))
  const groups = content.groups
  const poemGroups = groupsOfBoard.poem || []
  const idioms = itemsOfBoard.idiom || []
  const poems = itemsOfBoard.poem || []
  const shiziGroups = groupsOfBoard.shizi || []
  const shiziItems = itemsOfBoard.shizi || []
  const chainWords = content.chain?.words || []
  const byId = Object.fromEntries(boards.flatMap((b) => itemsOfBoard[b.board]).map((i) => [i.id, i]))

  // groupKey -> 所属板块定义，一次建好，后面全是查表
  const ownerOfGroup = {}
  for (const b of boards) for (const g of groupsOfBoard[b.board]) ownerOfGroup[g.key] = b

  const boardDef = (board) => boards.find((b) => b.board === board) || null
  const groupsOf = (board) => groupsOfBoard[board] || []
  const ofGroup = (key) => {
    const b = ownerOfGroup[key]
    return b ? itemsOfBoard[b.board].filter((i) => i.group === key) : []
  }
  const boardOfGroup = (key) => ownerOfGroup[key]?.board || null
  const boardOfItem = (item) => (item ? boardOfGroup(item.group) : null)
  const groupOf = (key) => boards.flatMap((b) => groupsOfBoard[b.board]).find((g) => g.key === key) || null
  const unitOf = (board) => boardDef(board)?.unit || '个'
  const nameOf = (board) => boardDef(board)?.name || '内容'
  const totalOf = (board) => groupsOf(board).reduce((n, g) => n + ofGroup(g.key).length, 0)
  const titleOf = (item) => item?.word || item?.title || item?.formula || ''
  const metaOf = (item) => item?.word
    ? item.pinyin
    : (item?.sentence || `${item?.dynasty || ''} · ${item?.author || ''}`)
  const meaningPrompt = (item) => (item?.lines ? `《${item.title}》这首诗讲了什么？` : item?.sentence ? `「${item.sentence}」说的是哪个算式？` : `「${item?.word}」是什么意思？`)
  // 答题页/复习页的标题不能把答案印在屏幕上：口诀卡的 titleOf 就是算式、metaOf 就是口诀句，
  // 测验三题（选积、补口诀、互选）全靠它们藏答案，所以答题时只给不泄题的中性标题。
  const quizTitleOf = (item) => (item?.sentence ? '一句口诀' : titleOf(item))
  const quizMetaOf = (item) => (item?.sentence ? '' : metaOf(item))
  const routeName = (kind, board) => boardDef(board)?.routes?.[kind] || 'groups'

  return {
    groups, poemGroups, idioms, poems, shiziGroups, shiziItems, byId,
    chainWords,
    groupsOf, boardOfGroup, boardOfItem, ofGroup, groupOf,
    boardDef, unitOf, nameOf, totalOf, groupsOfBoard,
    titleOf, metaOf, meaningPrompt, quizTitleOf, quizMetaOf, routeName,
  }
}

// 徽章注册表已收进 catalog.mjs 前后端共用（ADR 0005 契约面），这里转发给老引用
export { BADGES } from './catalog.mjs'

export const AVATARS = ['panda', 'rabbit', 'fox', 'tiger', 'owl', 'chick', 'frog', 'lion']

// 并发调用 boot() 时复用同一个请求；否则路由守卫可能拿到还没加载完的进度
let bootPromise = null

export const useSession = defineStore('session', {
  state: () => ({
    booted: false,
    needsSetup: false,
    kid: null,     // {id, name, avatar, pinyinAll, equipped}
    progress: null // /api/progress 的返回
  }),
  getters: {
    isLogin: (s) => !!s.kid,
    learnedCount: (s) => s.progress ? Object.keys(s.progress.learned).length : 0,
    starsOf: (s) => (id) => s.progress?.learned?.[id]?.stars || 0,
    stageOf: (s) => (id) => s.progress?.learned?.[id]?.stage || 0,
    isRemembered: (s) => (id) => (s.progress?.learned?.[id]?.stage || 0) >= 5,
    groupUnlocked: (s) => (g) => s.progress?.unlocked?.includes(g) || false,
    chainUnlocked: (s) => s.progress?.chainUnlocked ?? ((s.progress?.boardCounts?.idiom || 0) > 0)
  },
  actions: {
    async boot() {
      if (this.booted) return
      if (bootPromise) return bootPromise
      bootPromise = (async () => {
        const b = await api('/bootstrap')
        this.needsSetup = b.needsSetup
        if (!b.needsSetup && kidToken()) {
          try {
            this.kid = await api('/me')
            this.progress = await api('/progress')
          } catch {
            setKidToken('')
            this.kid = null
          }
        }
        this.booted = true
      })()
      try { await bootPromise } finally { bootPromise = null }
    },
    async refreshProgress() {
      if (this.kid) {
        this.progress = await api('/progress')
        this.kid = await api('/me')
      }
    }
  }
})
