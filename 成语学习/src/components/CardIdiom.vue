<script setup>
import PinyinText from './PinyinText.vue'

defineProps({ item: { type: Object, required: true }, group: Object, rubyAll: Boolean })
defineEmits(['toggle-ruby'])
</script>

<template>
  <div>
    <div class="card" style="margin-top: 16px">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px">
        <h2 style="margin: 0; flex: 1">📖 故事</h2>
        <button class="btn ghost" style="min-height: 44px; font-size: 16px; padding: 4px 16px" @click="$emit('toggle-ruby')">
          {{ rubyAll ? '拼音：开' : '拼音：关' }}
        </button>
      </div>
      <p style="margin: 0; color: var(--muted); font-size: 15px" v-if="!rubyAll">遇到不认识的字，点一下它就有拼音</p>
      <PinyinText :text="item.story" :ruby="rubyAll" />
    </div>

    <div class="card" :style="{ borderColor: group?.color, background: '#FFFDF6' }" style="margin-top: 16px">
      <h2 style="margin: 0 0 6px">💡 总结</h2>
      <p style="margin: 0; font-size: 20px; line-height: 1.8">{{ item.summary }}</p>
    </div>
  </div>
</template>
