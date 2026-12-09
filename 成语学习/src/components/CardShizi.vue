<script setup>
import { computed } from 'vue'
import PinyinText from './PinyinText.vue'

const props = defineProps({ item: { type: Object, required: true }, group: Object, rubyAll: Boolean })
defineEmits(['toggle-ruby'])

// 田字格按字归并：多音字卡的 chars 是一条一个读音，直接铺会把同一个字画成两格、看着像渲染 bug。
// 一格只练一个字形，读音并列在格子下面，具体到词怎么读交给「用一用」。
const ziCells = computed(() => {
  const byZi = new Map()
  for (const c of props.item?.chars || []) {
    if (!byZi.has(c.zi)) byZi.set(c.zi, { zi: c.zi, pinyins: [], radical: c.radical, strokes: c.strokes })
    byZi.get(c.zi).pinyins.push(c.pinyin)
  }
  return [...byZi.values()]
})
// 点字出的拼音要和卡片上声明的读音一致——多音字尤其不能让 pinyin-pro 现场猜。
// 多音字卡上同一个字会出现多次、读音各不相同，卡片级的表会互相覆盖，所以按例句逐条钉。
const fixesFor = (c) => ({
  ...Object.fromEntries((props.item?.chars || []).map((x) => [x.zi, x.pinyin])),
  [c.zi]: c.pinyin,
})
</script>

<template>
  <div>
    <div class="card pop-in" style="margin-top: 16px">
      <div class="zi-row">
        <div v-for="g in ziCells" :key="g.zi" class="zi-cell">
          <div class="tian" :style="{ borderColor: group?.color || '#E8DFC8' }">
            <span class="tian-h"></span><span class="tian-v"></span>
            <b class="tian-zi">{{ g.zi }}</b>
          </div>
          <div class="zi-pinyin">{{ g.pinyins.join(' / ') }}</div>
          <div class="zi-meta">部首 {{ g.radical }} · {{ g.strokes }} 画</div>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 10px; margin-top: 6px">
        <button class="btn ghost" style="min-height: 44px; font-size: 16px; padding: 4px 16px; margin: 0 auto" @click="$emit('toggle-ruby')">
          {{ rubyAll ? '拼音：开' : '拼音：关' }}
        </button>
      </div>
    </div>

    <div class="card" :style="{ borderColor: group?.color, background: '#FFFDF6' }" style="margin-top: 16px">
      <h2 style="margin: 0 0 6px">💡 怎么分</h2>
      <p style="margin: 0; font-size: 20px; line-height: 1.8">{{ item.tip }}</p>
    </div>

    <div class="card" style="margin-top: 16px">
      <h2 style="margin: 0 0 10px">✏️ 用一用</h2>
      <p style="margin: 0 0 8px; color: var(--muted); font-size: 15px" v-if="!rubyAll">遇到不认识的字，点一下它就有拼音</p>
      <div v-for="c in item.chars" :key="c.zi + c.pinyin" class="zi-usage">
        <div class="zi-word"><b>{{ c.word }}</b><span style="color: var(--muted); font-size: 15px; margin-left: 8px">{{ c.pinyin }}</span></div>
        <PinyinText :text="c.sentence" :ruby="rubyAll" :fixes="fixesFor(c)" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 田字格：识字卡的视觉主体是字形本身，不靠插图 */
.zi-row {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  justify-content: center;
}
.zi-cell {
  text-align: center;
  min-width: 96px;
}
.tian {
  position: relative;
  width: 96px;
  height: 96px;
  margin: 0 auto;
  border: 3px solid #E8DFC8;
  border-radius: 10px;
  background: #FFFDF6;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.tian-h, .tian-v { position: absolute; }
.tian-h { left: 0; right: 0; top: 50%; border-top: 2px dashed #DCC8A0; }
.tian-v { top: 0; bottom: 0; left: 50%; border-left: 2px dashed #DCC8A0; }
.tian-zi {
  position: relative;
  font-size: 62px;
  font-weight: 700;
  line-height: 1;
}
.zi-pinyin { font-size: 19px; font-weight: 700; margin-top: 6px; }
.zi-meta { font-size: 14px; color: var(--muted); }
.zi-usage { padding: 10px 0; border-bottom: 1px dashed #E8DFC8; }
.zi-usage:last-child { border-bottom: 0; }
.zi-word { font-size: 21px; margin-bottom: 2px; }
</style>
