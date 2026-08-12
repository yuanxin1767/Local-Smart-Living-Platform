<template>
  <div class="bubble-row" :class="message.role">
    <div class="bubble">
      <p>{{ message.content }}</p>
      <div v-if="message.cards?.length" class="card-list">
        <div v-for="card in message.cards" :key="card.shopId || card.name" class="mini-card">
          <div class="mini-card-title">
            <strong>{{ card.name }}</strong>
            <span v-if="Number(card.shopId) >= 1000" class="demo-tag">演示门店</span>
          </div>
          <span>评分：{{ card.score }}</span>
          <span>人均：¥{{ card.price }}</span>
          <span v-if="card.distanceMeters != null">距当前位置：约 {{ Math.round(card.distanceMeters) }} 米</span>
          <p>{{ card.reason }}</p>
          <el-button
            v-if="card.shopId"
            link
            type="primary"
            :icon="Location"
            @click="openShop(card.shopId)"
          >
            查看店铺与导航
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Location } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';

const router = useRouter();

defineProps({
  message: {
    type: Object,
    required: true
  }
});

function openShop(shopId) {
  router.push(`/shop/${shopId}`);
}
</script>

<style scoped lang="scss">
.bubble-row {
  display: flex;
  margin-bottom: 12px;
}

.bubble-row.user {
  justify-content: flex-end;
}

.bubble-row.assistant {
  justify-content: flex-start;
}

.bubble {
  max-width: min(86%, 520px);
  padding: 12px 14px;
  border-radius: 18px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.user .bubble {
  color: #222;
  background: #ffffff;
}

.assistant .bubble {
  color: #444;
  background: #f3f4f6;
}

.bubble p {
  margin: 0;
  line-height: 1.7;
  white-space: pre-wrap;
}

.card-list {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

.mini-card {
  display: grid;
  gap: 6px;
  padding: 12px;
  border-radius: 8px;
  background: #fff;
}

.mini-card span,
.mini-card p {
  font-size: 13px;
  color: #666;
}

.mini-card-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mini-card-title .demo-tag {
  padding: 3px 6px;
  color: #735800;
  font-size: 11px;
  border-radius: 4px;
  background: #fff0ad;
}
</style>
