<script setup>
import { ref } from 'vue'
defineProps({ item: { type: Object, required: true }, group: Object })
// 背的口诀默认遮住，点开才给看——不遮的话孩子看着积念出眼前那行字就行，「背」这个动作会被跳过
const revealed = ref(false)
</script>

<template>
  <div>
    <!-- 口诀卡的视觉主体是算式本身（同识字卡不配插图的先例） -->
    <div class="card pop-in" style="margin-top: 16px; text-align: center; padding: 28px 16px">
      <div class="kk-formula">{{ item.formula }}</div>
      <div class="kk-sentence" :style="{ color: group?.color || '#4A7FB5' }">「{{ item.sentence }}」</div>
      <p style="margin: 12px 0 0; color: var(--muted); font-size: 16px">
        {{ item.a }} 个 {{ item.b }} 相加，或者 {{ item.b }} 个 {{ item.a }} 相加，都等于 {{ item.ji }}
      </p>
    </div>

    <!-- 第二卡：遮住口诀自己背——先看积，心里念一遍，再点开核对 -->
    <div class="card" style="margin-top: 16px; text-align: center; padding: 24px 16px">
      <h2 style="margin: 0 0 4px">🗣️ 换你考自己</h2>
      <p style="margin: 0 0 10px; color: var(--muted); font-size: 16px">看到积，先在心里念口诀，再点开核对</p>
      <div class="kk-ji">{{ item.ji }}</div>
      <div class="kk-answer" :class="{ masked: !revealed }">{{ revealed ? `「${item.sentence}」` : '「？？？」' }}</div>
      <button class="btn ghost" style="min-height: 44px; font-size: 16px; padding: 4px 16px; margin: 12px auto 0" @click="revealed = !revealed">
        {{ revealed ? '遮上，再背一遍' : '背完了，看口诀' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.kk-formula {
  font-size: 46px;
  font-weight: 800;
  letter-spacing: 2px;
}
.kk-sentence {
  font-size: 34px;
  font-weight: 800;
  margin-top: 8px;
}
.kk-ji {
  font-size: 56px;
  font-weight: 800;
  color: #E8604C;
}
.kk-answer {
  margin-top: 6px;
  font-size: 26px;
  font-weight: 700;
  color: var(--muted);
}
.kk-answer.masked { color: #DCC8A0; letter-spacing: 3px; }
</style>
