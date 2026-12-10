<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api.js'
import { STAGES, QUESTION_COUNT, PASS_COUNT, PROMOTE_STREAK, genRound, isQualified } from '../math-logic.mjs'
import { chime, fanfare } from '../sound.js'
import Icon from '../components/Icon.vue'

// 练习场：不给星星、不算打卡（ADR 0003）。升段只看正确率，用时不设门槛（ADR 0008）
const router = useRouter()
const view = ref('menu') // menu | play | result
const loading = ref(true)
const error = ref('')
const progress = ref(null)

const playId = ref(0)
const stage = ref(1)
const questions = ref([])
const idx = ref(0)
const typed = ref('')
const correctCount = ref(0)
const wrongReveal = ref(false) // 答错后亮出正确答案的 1.5 秒，此间键盘不可点
const result = ref(null)
const startAt = ref(0)
const nowTs = ref(0)
let timer = null
let revealTimer = null

const q = computed(() => questions.value[idx.value] || null)
const elapsed = computed(() => Math.max(0, (nowTs.value - startAt.value) / 1000))
const streakLeft = computed(() => Math.max(0, PROMOTE_STREAK - (progress.value?.streak || 0)))

const fmt = (s) => (s == null ? '—' : `${Math.round(s * 10) / 10} 秒`)

async function load() {
  loading.value = true
  try { progress.value = await api('/math/progress') } catch (e) { error.value = e.message }
  loading.value = false
}

async function startStage(s) {
  error.value = ''
  try {
    const r = await api('/math/start', { method: 'POST', body: { stage: s } })
    playId.value = r.playId
    stage.value = s
    questions.value = genRound(s)
    idx.value = 0
    typed.value = ''
    correctCount.value = 0
    wrongReveal.value = false
    result.value = null
    startAt.value = Date.now()
    nowTs.value = startAt.value
    clearInterval(timer)
    timer = setInterval(() => { nowTs.value = Date.now() }, 100)
    view.value = 'play'
  } catch (e) { error.value = e.message }
}

function press(k) {
  if (wrongReveal.value) return
  if (k === 'del') { typed.value = typed.value.slice(0, -1); return }
  if (k === 'ok') { submit(); return }
  if (typed.value.length >= 4) return
  typed.value += k
}

function submit() {
  if (!typed.value || !q.value) return
  const right = Number(typed.value) === q.value.answer
  if (right) {
    correctCount.value++
    chime()
    next()
  } else {
    wrongReveal.value = true
    revealTimer = setTimeout(() => { wrongReveal.value = false; next() }, 1500)
  }
}

function next() {
  typed.value = ''
  if (idx.value >= questions.value.length - 1) finish()
  else idx.value++
}

async function finish() {
  clearInterval(timer)
  const seconds = Math.round((Date.now() - startAt.value) / 100) / 10
  try {
    result.value = await api('/math/finish', {
      method: 'POST',
      body: { playId: playId.value, correct: correctCount.value, seconds },
    })
    if (result.value.qualified) fanfare()
    view.value = 'result'
  } catch (e) {
    // 结果没送出去就回到菜单的话，把这一局按半途退出留痕，别让它变成永远停在 half-open 的行
    api('/math/abandon', {
      method: 'POST',
      body: { playId: playId.value, attempted: idx.value + 1, correct: correctCount.value },
    }).catch(() => {})
    error.value = e.message
    view.value = 'menu'
  }
}

// 半途退出不弹确认（练习场无惩罚），但留一行未完成的局给完赛率用（ADR 0008）
function quit() {
  api('/math/abandon', {
    method: 'POST',
    body: { playId: playId.value, attempted: idx.value, correct: correctCount.value },
  }).catch(() => {})
  clearInterval(timer)
  clearTimeout(revealTimer)
  wrongReveal.value = false
  view.value = 'menu'
  load()
}

onMounted(load)
onUnmounted(() => { clearInterval(timer); clearTimeout(revealTimer) })
</script>

<template>
  <div class="page page-no-nav" :class="{ playing: view === 'play' }" style="max-width: 640px">
    <div class="topbar">
      <div class="back" @click="view === 'play' ? quit() : router.back()"><Icon name="back" :size="26" /></div>
      <div style="flex: 1; min-width: 0">
        <b style="font-size: 26px">口算闪卡</b>
        <div style="color: var(--muted)">练速度 · 冲段位 · 不给星星</div>
      </div>
    </div>

    <div v-if="error" class="card" style="color: #E8604C">{{ error }}</div>

    <!-- 段位选择 -->
    <template v-if="view === 'menu'">
      <div v-if="loading" class="card" style="text-align: center; color: var(--muted)">加载中…</div>
      <template v-else>
        <div class="card" style="display: flex; align-items: center; gap: 14px; margin-bottom: 14px">
          <Icon name="trophy" :size="34" style="color: #C79213" />
          <div style="flex: 1">
            <b style="font-size: 20px">已到段位 {{ progress?.maxStage ?? 1 }}</b>
            <div style="color: var(--muted); font-size: 15px">
              完赛 {{ progress?.totalPlays ?? 0 }} 局
              <template v-if="(progress?.maxStage ?? 1) < STAGES.length"> · 再连赢 {{ streakLeft }} 局合格局升下一段</template>
              <template v-else> · 已是最高段位</template>
            </div>
          </div>
        </div>
        <div
          v-for="s in progress?.stages || []" :key="s.id"
          class="card" style="display: flex; align-items: center; gap: 14px; margin-bottom: 12px"
          :style="s.locked ? 'opacity: 0.55' : 'cursor: pointer; border-color: #4A7FB5'"
          @click="!s.locked && startStage(s.id)"
        >
          <div style="font-size: 34px; width: 44px; text-align: center">{{ s.locked ? '🔒' : ['➕', '➕', '✖️', '➗', '🚀'][s.id - 1] }}</div>
          <div style="flex: 1; min-width: 0">
            <b style="font-size: 21px">段位 {{ s.id }} · {{ s.name }}</b>
            <div style="color: var(--muted); font-size: 15px">
              {{ s.hint }}<template v-if="s.best != null">　·　最快 {{ fmt(s.best) }}</template>
            </div>
          </div>
          <span v-if="!s.locked && s.id === progress?.maxStage && progress.streak > 0" class="chip" style="color: #5E8C61">
            连赢 {{ progress.streak }}/{{ PROMOTE_STREAK }}
          </span>
          <Icon v-if="!s.locked" name="star" :size="22" style="color: #F5B841" />
        </div>
        <p style="text-align: center; color: var(--muted); font-size: 15px; margin: 14px 0 0">
          连续 {{ PROMOTE_STREAK }} 局答对 {{ PASS_COUNT }} 题以上就升段，答错不惩罚，练哪一段都行
        </p>
      </template>
    </template>

    <!-- 答题 -->
    <template v-else-if="view === 'play'">
      <div style="display: flex; gap: 8px; margin: 6px 0 12px">
        <span class="chip" style="color: #4A7FB5">段位 {{ stage }}</span>
        <span class="chip" style="color: var(--muted)">{{ idx + 1 }} / {{ QUESTION_COUNT }} 题</span>
        <span class="chip" style="color: #C79213">{{ elapsed.toFixed(1) }} 秒</span>
      </div>
      <div class="card q-card">
        <div class="q-text">{{ q?.text }}</div>
        <div class="q-input">
          <template v-if="wrongReveal">
            <span style="color: #E8604C">{{ typed || '—' }}</span>
            <span style="color: #5E8C61">　正确是 {{ q?.answer }}</span>
          </template>
          <template v-else>{{ typed || '—' }}</template>
        </div>
      </div>
      <div class="keypad">
        <button v-for="n in ['1', '2', '3', '4', '5', '6', '7', '8', '9']" :key="n" class="key" @click="press(n)">{{ n }}</button>
        <button class="key ghost" @click="press('del')">⌫</button>
        <button class="key" @click="press('0')">0</button>
        <button class="key ok" :disabled="!typed || wrongReveal" @click="press('ok')">✓</button>
      </div>
    </template>

    <!-- 结果 -->
    <template v-else-if="view === 'result' && result">
      <div class="card" style="text-align: center; padding: 34px 22px">
        <div style="font-size: 52px">{{ result.qualified ? '🎉' : '🌙' }}</div>
        <h1 style="margin: 6px 0">答对 {{ result.correct }} / {{ QUESTION_COUNT }} 题</h1>
        <p style="font-size: 20px; margin: 0">
          用时 {{ result.seconds }} 秒
          <template v-if="result.qualified">　本段最快 {{ fmt(result.best) }}</template>
        </p>
        <p v-if="result.isRecord" style="color: #C79213; font-weight: 700; font-size: 19px">⭐ 新纪录！这是这一段你的最快成绩</p>
        <p v-else-if="!result.qualified" style="color: var(--muted); font-size: 17px; margin: 6px 0 0">
          答对 {{ PASS_COUNT }} 题以上才算合格局，再来一局肯定行
        </p>
        <p v-if="result.promoted" style="color: #5E8C61; font-weight: 700; font-size: 22px">🚀 升到段位 {{ result.maxStage }} 啦！</p>
        <p v-for="b in result.newBadges" :key="b" style="color: #C79213; font-size: 17px">叮！收到新徽章</p>
        <div style="display: flex; gap: 12px; justify-content: center; margin-top: 20px; flex-wrap: wrap">
          <button class="btn big blue" @click="startStage(stage)">再来一局</button>
          <button class="btn ghost" @click="view = 'menu'">换一段</button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.q-card { text-align: center; padding: 30px 20px 26px; }
.q-text { font-size: 44px; font-weight: 700; letter-spacing: 2px; }
.q-input {
  margin-top: 16px; font-size: 34px; font-weight: 700; min-height: 48px;
  border-bottom: 3px dashed var(--muted); display: inline-block; padding: 0 30px 4px;
}
.keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 18px; }
/* 一屏一题时把整页撑满视口，键盘靠到屏幕底部（DESIGN 六期「底部键盘」）：
   孩子拇指的自然活动区在下半屏，键盘浮在中上部等于让他每次都抬手。
   内容超过一屏时 auto margin 自然失效，不会挤压或溢出。 */
.playing { display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; }
/* padding-top 保住键盘与题卡之间的 18px：内容超过一屏时 auto margin 会归零，只靠 margin-top 会贴住题卡 */
.playing .keypad { margin-top: auto; padding-top: 18px; }
.key {
  font-size: 28px; font-weight: 700; padding: 16px 0; border-radius: 16px;
  border: none; background: #fff; color: var(--ink, #3D3A36); box-shadow: 0 2px 0 #E8DFC8;
  font-family: inherit;
}
.key:active { transform: translateY(2px); box-shadow: none; }
.key.ghost { background: #F5F1E8; }
.key.ok { background: #4A7FB5; color: #fff; }
.key:disabled { opacity: 0.45; }
</style>
