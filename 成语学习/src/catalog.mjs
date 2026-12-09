// 前端侧的板块注册表与装扮目录：纯数据，不引 pinia / content.json，
// 所以 tests/registry.test.mjs 能直接 import 它，和服务端那两份对照。
// 服务端副本：server/board-rules.js 的 BOARDS、server/stars.js 的 OUTFITS。

// name、title、again、routes、icon、color、bg、desc 是视图侧字段，服务端不需要；
// board / groupsKey / itemsKey / unit / title 必须与服务端逐字相同。
// 首页卡片外观与进度页图标都从这里读（ADR 0005：板块外观不再散落在各个视图里）。
export const BOARDS = [
  {
    board: 'idiom', groupsKey: 'groups', itemsKey: 'idioms',
    name: '成语', unit: '个', title: '成语篇章', again: '故事',
    icon: '🏮', color: '#F5B841', bg: 'linear-gradient(180deg, #fff 0%, #FFF3D6 100%)', desc: '故事 · 星星 · 徽章',
    routes: { groups: 'groups', group: 'group', learn: 'learn', quiz: 'quiz' },
  },
  {
    board: 'poem', groupsKey: 'poemGroups', itemsKey: 'poems',
    name: '古诗', unit: '首', title: '古诗篇章', again: '诗',
    icon: '📜', color: '#6FA8DC', bg: 'linear-gradient(180deg, #fff 0%, #EAF3FB 100%)', desc: '读诗 · 听故事 · 答三题',
    routes: { groups: 'poem-groups', group: 'poem-group', learn: 'poem-learn', quiz: 'poem-quiz' },
  },
  {
    board: 'shizi', groupsKey: 'shiziGroups', itemsKey: 'shiziItems',
    name: '识字', unit: '张', title: '识字篇章', again: '这组字',
    icon: '✏️', color: '#5E8C61', bg: 'linear-gradient(180deg, #fff 0%, #EAF6EC 100%)', desc: '长得像的字 · 一字多音',
    routes: { groups: 'shizi-groups', group: 'shizi-group', learn: 'shizi-learn', quiz: 'shizi-quiz' },
  },
  {
    board: 'kk', groupsKey: 'kkGroups', itemsKey: 'kkItems',
    name: '口诀', unit: '句', title: '口诀篇章', again: '口诀',
    icon: '🧮', color: '#F09A4A', bg: 'linear-gradient(180deg, #fff 0%, #FFF3D6 100%)', desc: '背口诀 · 一句一卡',
    routes: { groups: 'kk-groups', group: 'kk-group', learn: 'kk-learn', quiz: 'kk-quiz' },
  },
]

// 徽章注册表（ADR 0005 的契约面之一）：前后端共用这一份。
// 服务端 badges.js 按它颁发，前端 store 直接展示，tests/registry.test.mjs 盯住一致。
// color 是前端展示字段，服务端忽略。
export const BADGES = [
  { id: 'learn-10', name: '成语小书生', hint: '学会 10 个成语', kind: 'learn', board: 'idiom', threshold: 10, color: '#F5B841' },
  { id: 'learn-30', name: '成语小达人', hint: '学会 30 个成语', kind: 'learn', board: 'idiom', threshold: 30, color: '#F5B841' },
  { id: 'learn-60', name: '成语大王', hint: '学会全部 60 个成语', kind: 'learn', board: 'idiom', threshold: 60, color: '#F5B841' },
  { id: 'streak-3', name: '三天小火苗', hint: '连续打卡 3 天', kind: 'streak', threshold: 3, color: '#E8604C' },
  { id: 'streak-7', name: '一鼓作气', hint: '连续打卡 7 天', kind: 'streak', threshold: 7, color: '#E8604C' },
  { id: 'streak-14', name: '锲而不舍', hint: '连续打卡 14 天', kind: 'streak', threshold: 14, color: '#E8604C' },
  { id: 'streak-30', name: '恒心传奇', hint: '连续打卡 30 天', kind: 'streak', threshold: 30, color: '#E8604C' },
  { id: 'group-dongwu', name: '动物大师', hint: '学完「动物伙伴」', kind: 'group', group: 'dongwu', color: '#F09A4A' },
  { id: 'group-shuzi', name: '数字大师', hint: '学完「神奇的数字」', kind: 'group', group: 'shuzi', color: '#6FA8DC' },
  { id: 'group-ziran', name: '自然大师', hint: '学完「大自然」', kind: 'group', group: 'ziran', color: '#7CA982' },
  { id: 'group-renwu', name: '人物大师', hint: '学完「了不起的人」', kind: 'group', group: 'renwu', color: '#E8604C' },
  { id: 'group-jizhi', name: '智慧大师', hint: '学完「聪明办法」', kind: 'group', group: 'jizhi', color: '#A67AB5' },
  { id: 'group-shenhua', name: '神话大师', hint: '学完「神话传说」', kind: 'group', group: 'shenhua', color: '#F5B841' },
  { id: 'poem-10', name: '古诗小书生', hint: '学会 10 首古诗', kind: 'learn', board: 'poem', threshold: 10, color: '#6FA8DC' },
  { id: 'poem-30', name: '古诗小达人', hint: '学会 30 首古诗', kind: 'learn', board: 'poem', threshold: 30, color: '#6FA8DC' },
  { id: 'poem-75', name: '古诗大王', hint: '学会全部 75 首古诗', kind: 'learn', board: 'poem', threshold: 75, color: '#6FA8DC' },
  { id: 'group-siji', name: '四季大师', hint: '学完「四季风光」', kind: 'group', group: 'siji', color: '#6FA8DC' },
  { id: 'group-shanshui', name: '山水大师', hint: '学完「山水田园」', kind: 'group', group: 'shanshui', color: '#6FA8DC' },
  { id: 'group-huaren', name: '情谊大师', hint: '学完「思念与送别」', kind: 'group', group: 'huaren', color: '#A67AB5' },
  { id: 'group-yongwu', name: '明理大师', hint: '学完「咏物明理」', kind: 'group', group: 'yongwu', color: '#F09A4A' },
  { id: 'group-jiaguo', name: '家国大师', hint: '学完「家国与童年」', kind: 'group', group: 'jiaguo', color: '#E8604C' },
  { id: 'shizi-10', name: '识字小书生', hint: '学会 10 组字', kind: 'learn', board: 'shizi', threshold: 10, color: '#5E8C61' },
  { id: 'shizi-30', name: '识字小达人', hint: '学会 30 组字', kind: 'learn', board: 'shizi', threshold: 30, color: '#5E8C61' },
  { id: 'shizi-100', name: '识字大王', hint: '学会全部 100 组字', kind: 'learn', board: 'shizi', threshold: 100, color: '#5E8C61' },
  { id: 'group-xingjin', name: '形近大师', hint: '学完「形近字」', kind: 'group', group: 'xingjin', color: '#4A7FB5' },
  { id: 'group-duoyin', name: '多音大师', hint: '学完「多音字」', kind: 'group', group: 'duoyin', color: '#F5B841' },
  { id: 'group-tongyin', name: '同音大师', hint: '学完「同音字」', kind: 'group', group: 'tongyin', color: '#5E8C61' },
  { id: 'group-yicuo', name: '易错大师', hint: '学完「易错字」', kind: 'group', group: 'yicuo', color: '#A67AB5' },
  { id: 'chain-10', name: '接龙高手', hint: '完成 10 局接龙', kind: 'chain', threshold: 10, color: '#A67AB5' },
  // 六期：口算闪卡（只数完赛局；升段在界面上已有强反馈，不发徽章）
  { id: 'math-10', name: '口算小学徒', hint: '完成 10 局口算', kind: 'math', threshold: 10, color: '#4A7FB5' },
  { id: 'math-50', name: '口算小快手', hint: '完成 50 局口算', kind: 'math', threshold: 50, color: '#4A7FB5' },
  { id: 'math-100', name: '口算大王', hint: '完成 100 局口算', kind: 'math', threshold: 100, color: '#4A7FB5' },
  // 七期：乘法口诀板块
  { id: 'kk-10', name: '口诀小学徒', hint: '学会 10 句口诀', kind: 'learn', board: 'kk', threshold: 10, color: '#F09A4A' },
  { id: 'kk-30', name: '口诀小能手', hint: '学会 30 句口诀', kind: 'learn', board: 'kk', threshold: 30, color: '#F09A4A' },
  { id: 'kk-45', name: '口诀大王', hint: '学会全部 45 句口诀', kind: 'learn', board: 'kk', threshold: 45, color: '#F09A4A' },
]

// 装扮目录（与服务端 stars.js 保持一致）
export const OUTFITS = [
  { id: 'straw-hat', slot: 'hat', name: '草帽', price: 5 },
  { id: 'round-glasses', slot: 'glasses', name: '圆眼镜', price: 5 },
  { id: 'red-scarf', slot: 'scarf', name: '红围巾', price: 5 },
  { id: 'bow', slot: 'head', name: '蝴蝶结', price: 6 },
  { id: 'star-headband', slot: 'head', name: '星星发箍', price: 30 },
  { id: 'tiger-hat', slot: 'hat', name: '虎头帽', price: 8 },
  { id: 'sunglasses', slot: 'glasses', name: '墨镜', price: 8 },
  { id: 'rainbow-scarf', slot: 'scarf', name: '彩虹围巾', price: 8 },
  { id: 'magic-hat', slot: 'hat', name: '魔法帽', price: 10 },
  { id: 'dr-hat', slot: 'hat', name: '博士帽', price: 12 },
  { id: 'crown', slot: 'hat', name: '金皇冠', price: 15 },
  { id: 'bamboo-hat', slot: 'hat', name: '竹斗笠', price: 40 },
  { id: 'scene-starry', slot: 'scene', name: '星空', price: 12 },
  { id: 'scene-meadow', slot: 'scene', name: '草地', price: 12 },
  { id: 'scene-undersea', slot: 'scene', name: '海底', price: 15 },
  { id: 'scene-forest', slot: 'scene', name: '森林', price: 15 },
  { id: 'scene-castle', slot: 'scene', name: '彩虹城堡', price: 50 },
  { id: 'scene-pond', slot: 'scene', name: '小池', price: 60 },
  { id: 'scene-fishing', slot: 'scene', name: '渔歌子', price: 80 },
  // 七期新装扮（ADR 0009：目录至少 +90★，凑齐 45 句 × 2★ 的新增供给）
  { id: 'scene-market', slot: 'scene', name: '口诀集市', price: 60 },
  { id: 'abacus', slot: 'scarf', name: '算盘挂饰', price: 30 },
]
