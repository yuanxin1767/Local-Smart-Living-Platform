<template>
  <section v-if="visible" class="common-follow-panel">
    <div class="common-head">
      <strong>共同关注</strong>
      <el-button size="small" text :loading="loading" @click="loadCommonFollows">刷新</el-button>
    </div>
    <div v-if="commonUsers.length" class="common-list">
      <span v-for="user in commonUsers" :key="user.id" class="common-user">
        <el-avatar :src="resolveImage(user.icon, defaultAvatar)" :size="24" />
        {{ user.nickName || user.nickname || '用户' }}
      </span>
    </div>
    <span v-else class="empty-common">暂无共同关注</span>
  </section>
</template>

<script setup>
import { followApi } from '@/api/modules/follow';
import { useUserStore } from '@/store/user';
import { DEFAULT_AVATAR, resolveImage } from '@/utils/image';

const props = defineProps({
  userId: {
    type: [Number, String],
    default: null
  }
});

const userStore = useUserStore();
const commonUsers = ref([]);
const loading = ref(false);
const defaultAvatar = DEFAULT_AVATAR;

const visible = computed(() => {
  const currentUserId = userStore.profile?.id;
  return Boolean(userStore.isLoggedIn && props.userId && Number(props.userId) !== Number(currentUserId));
});

watch(
  () => [props.userId, userStore.profile?.id, userStore.isLoggedIn],
  () => {
    loadCommonFollows();
  },
  { immediate: true }
);

async function loadCommonFollows() {
  if (!visible.value) {
    commonUsers.value = [];
    return;
  }
  loading.value = true;
  try {
    commonUsers.value = await followApi.common(props.userId).catch(() => []);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped lang="scss">
.common-follow-panel {
  display: grid;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: #fafafa;
}

.common-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.common-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.common-user {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #666;
  font-size: 13px;
}

.empty-common {
  color: #999;
  font-size: 13px;
}
</style>
