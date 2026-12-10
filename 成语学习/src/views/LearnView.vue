<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.js'
import { useSession, useContent } from '../store.js'
import Icon from '../components/Icon.vue'
import { CARD_COMPONENTS } from '../card-components.mjs'

const route = useRoute()
const router = useRouter()
const session = useSession()
const content = useContent()

const item = computed(() => content.byId[route.params.id])
const board = computed(() => content.boardOfItem(item.value) || route.meta.board || 'idiom')
const group = computed(() => (item.value ? content.groupOf(item.value.group) : null))
// 顶栏副标题不能印要背的答案：口诀卡的 sentence 就是口诀本身，抬眼就能看见，「换你考自己」那一步就白设计了。
// 答题页早有同样的避让（store.js 的 quizMetaOf），这里补学习页这一处；只此一处，
// 篇章列表、进度页、复习页仍照旧显示口诀——那里它是识别卡片用的，不是答案。
const metaLine = computed(() => {
  const it = item.value
  if (!it) return ''
  return [it.sentence ? '' : content.metaOf(it), group.value?.name].filter(Boolean).join('　·　')
})
const groupsName = computed(() => content.routeName('groups', board.value))
const quizName = computed(() => content.routeName('quiz', board.value))
const cardComp = computed(() => CARD_COMPONENTS[board.value])

// 全文注音的记法沿用各板块现状：古诗/识字存本机、成语存孩子档案（开关在各自卡片组件里）。
// 识字默认关着——这一张要练的正是认字形，五句全叠上拼音就把练习抵消了；
// 不认得点一下那个字就有拼音。
const rubyKey = `cyly_${board.value}_pinyin_${session.kid?.id || 'guest'}`
const rubyStored = localStorage.getItem(rubyKey)
// 古诗、识字把开关存本机（没存过时：古诗默认开、识字默认关）；成语沿用孩子档案里的全局设置
const isShizi = computed(() => board.value === 'shizi')
const isPoem = computed(() => board.value === 'poem')
const rubyAll = ref(
  isShizi.value || isPoem.value
    ? (rubyStored === null ? !isShizi.value : rubyStored === '1')
    : !!session.kid?.pinyinAll
)
async function toggleRuby() {
  rubyAll.value = !rubyAll.value
  if (isShizi.value || isPoem.value) {
    localStorage.setItem(rubyKey, rubyAll.value ? '1' : '0')
    return
  }
  try { session.kid = await api('/me', { method: 'PUT', body: { pinyinAll: rubyAll.value } }) } catch {}
}

const myStars = computed(() => session.starsOf(item.value?.id))
// 今天的新学学满了（全平台合计 4 条，识字 3 张）：还能读，但再测不算学会、不给星
const capped = computed(() => {
  const c = session.progress?.caps?.[board.value]
  return !!c && (c.reached || c.globalReached) && myStars.value === 0
})
</script>

<template>
  <div class="page" style="max-width: 700px" v-if="item">
    <div class="topbar">
      <div class="back" @click="router.back()"><Icon name="back" :size="26" /></div>
      <div style="flex: 1; min-width: 0">
        <b style="font-size: 26px">{{ content.titleOf(item) }}</b>
        <div style="color: var(--muted)">{{ metaLine }}</div>
      </div>
      <div style="display: flex; gap: 2px; align-items: center">
        <Icon v-if="session.isRemembered(item.id)" name="crown" :size="24" style="color: #C79213" />
        <Icon v-for="n in 2" :key="n" name="star" :size="26" :style="{ color: myStars >= n ? '#F5B841' : '#E8DFC8' }" />
      </div>
    </div>

    <div class="card illo-card pop-in" v-if="item.illustration" v-html="item.illustration"></div>

    <!-- 卡片主体按板块走注册表（ADR 0005：新板块 = 一个组件 + 注册表一行） -->
    <component :is="cardComp" v-if="cardComp" :item="item" :group="group" :ruby-all="rubyAll" @toggle-ruby="toggleRuby" />
    <div v-else class="card" style="margin-top: 16px">这个板块还没有卡片组件（`card-components.mjs` 里没登记）。</div>

    <div style="margin-top: 22px">
      <button class="btn big" @click="router.push({ name: quizName, params: { id: item.id } })">
        {{ myStars > 0 ? (myStars === 2 ? '再测一次玩玩' : '再测一次，全对拿两颗星！') : '开始测验' }}
      </button>
      <p v-if="capped" style="text-align: center; color: #C79213; font-size: 16px; margin-top: 10px">
        今天的新学已经学满了——这一张还能读，但今天再测不算学会，明天来正好。
      </p>
      <p v-else style="text-align: center; color: var(--muted); font-size: 15px; margin-top: 10px">答对 3 题里的 2 题就能学会，不着急，可以多试几次</p>
    </div>
  </div>
  <div class="page" v-else>
    <div class="card">没有找到这个内容，<router-link :to="{ name: groupsName }">回篇章看看</router-link></div>
  </div>
</template>
