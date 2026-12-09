// 卡片展示注册表：板块 -> 学习页的卡片组件（ADR 0005 的契约面之一）。
// 新增板块 = 写一个 Card*.vue + 在这里加一行；LearnView 不再按板块写 if/else。
import CardIdiom from './components/CardIdiom.vue'
import CardPoem from './components/CardPoem.vue'
import CardShizi from './components/CardShizi.vue'
import CardKoujue from './components/CardKoujue.vue'

export const CARD_COMPONENTS = {
  idiom: CardIdiom,
  poem: CardPoem,
  shizi: CardShizi,
  kk: CardKoujue,
}
