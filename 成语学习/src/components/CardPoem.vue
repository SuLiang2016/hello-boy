<script setup>
import PinyinText from './PinyinText.vue'

defineProps({ item: { type: Object, required: true }, group: Object, rubyAll: Boolean })
defineEmits(['toggle-ruby'])
</script>

<template>
  <div>
    <div class="card" style="margin-top: 16px">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px">
        <div style="flex: 1; text-align: center">
          <h2 style="margin: 0">{{ item.title }}</h2>
          <div style="color: var(--muted)">{{ item.dynasty }} · {{ item.author }}</div>
        </div>
        <button class="btn ghost" style="min-height: 44px; font-size: 16px; padding: 4px 16px" @click="$emit('toggle-ruby')">
          {{ rubyAll ? '拼音：开' : '拼音：关' }}
        </button>
      </div>
      <div class="poem-text">
        <div v-for="(line, i) in item.lines" :key="i" class="poem-line">
          <PinyinText :text="line" :ruby="rubyAll" :fixes="item.fixes" />
        </div>
      </div>
      <p style="margin: 10px 0 0; color: var(--muted); font-size: 15px; text-align: center" v-if="!rubyAll">遇到不认识的字，点一下它就有拼音</p>
    </div>

    <div class="card" :style="{ borderColor: group?.color, background: '#FFFDF6' }" style="margin-top: 16px">
      <h2 style="margin: 0 0 6px">🌿 诗意讲解</h2>
      <p class="poem-note" style="margin: 0">{{ item.explanation }}</p>
    </div>

    <div class="card" style="margin-top: 16px">
      <h2 style="margin: 0 0 6px">📖 诗人小故事</h2>
      <p class="poem-note" style="margin: 0">{{ item.poetStory }}</p>
    </div>
  </div>
</template>

<style scoped>
.poem-text { text-align: center; }
.poem-line { font-size: 26px; line-height: 2.3; font-weight: 600; }
.poem-note { font-size: 20px; line-height: 1.9; }
</style>
