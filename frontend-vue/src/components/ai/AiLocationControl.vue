<template>
  <section class="ai-location-control" :class="{ compact }">
    <div class="location-main">
      <span class="location-icon">
        <el-icon><Location /></el-icon>
      </span>
      <div class="location-copy">
        <strong>{{ userStore.locationTitle }}</strong>
        <span>{{ userStore.locationSubtitle }}</span>
      </div>
    </div>

    <div class="location-actions">
      <el-tooltip content="使用浏览器当前位置" placement="top">
        <el-button circle :loading="userStore.locating" :disabled="aiStore.pending" @click="locate">
          <el-icon><Aim /></el-icon>
        </el-button>
      </el-tooltip>
      <el-tooltip v-if="userStore.userLocation" content="切回城市坐标" placement="top">
        <el-button circle :disabled="aiStore.pending" @click="clearLocation">
          <el-icon><RefreshLeft /></el-icon>
        </el-button>
      </el-tooltip>
    </div>
  </section>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { Aim, Location, RefreshLeft } from '@element-plus/icons-vue';
import { useAiStore } from '@/store/ai';
import { useUserStore } from '@/store/user';

defineProps({
  compact: {
    type: Boolean,
    default: false
  }
});

const aiStore = useAiStore();
const userStore = useUserStore();

async function locate() {
  try {
    await userStore.useCurrentLocation();
    ElMessage.success('已使用当前位置');
  } catch (error) {
    ElMessage.warning(error?.message || '定位失败');
  }
}

function clearLocation() {
  userStore.clearCurrentLocation();
  ElMessage.success('已切回城市坐标');
}
</script>

<style scoped lang="scss">
.ai-location-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #f1e0d4;
  border-radius: 10px;
  background: #fffaf6;
}

.ai-location-control.compact {
  padding: 10px 12px;
}

.location-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.location-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border-radius: 50%;
  color: var(--dp-primary);
  background: #fff1e6;
}

.location-copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.location-copy strong,
.location-copy span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.location-copy strong {
  color: #333;
  font-size: 14px;
}

.location-copy span {
  color: #888;
  font-size: 12px;
}

.location-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}
</style>
