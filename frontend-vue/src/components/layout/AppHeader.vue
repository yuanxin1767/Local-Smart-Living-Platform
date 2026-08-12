<template>
  <header class="app-header card-panel">
    <div class="location-box hover-lift" @click="cityDialogVisible = true">
      <el-icon><Location /></el-icon>
      <span>{{ userStore.userLocation ? '当前位置' : userStore.city }}</span>
      <el-icon><ArrowDown /></el-icon>
    </div>

    <div class="search-box">
      <el-input
        v-model="keywordModel"
        class="search-input"
        placeholder="搜索商家 / 美食关键词"
        clearable
        @clear="emitSearch"
        @focus="openSearchPanel"
        @blur="closeSearchPanelLater"
        @keyup.enter="emitSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
        <template #suffix>
          <el-button class="search-button" text circle @mousedown.prevent @click="emitSearch">
            <el-icon><Search /></el-icon>
          </el-button>
        </template>
      </el-input>

      <div v-if="searchPanelVisible && hasSearchSuggestions" class="search-suggest-panel">
        <div v-if="searchHistory.length" class="suggest-block">
          <div class="suggest-title">
            <span>最近搜索</span>
            <button v-if="userStore.isLoggedIn" type="button" @mousedown.prevent @click="clearSearchHistory">清空</button>
          </div>
          <div class="suggest-tags">
            <button v-for="item in searchHistory" :key="`history-${item}`" type="button" @mousedown.prevent @click="useSuggestion(item)">
              {{ item }}
            </button>
          </div>
        </div>

        <div v-if="hotKeywords.length" class="suggest-block">
          <div class="suggest-title">
            <span>热门搜索</span>
          </div>
          <div class="suggest-tags">
            <button v-for="item in hotKeywords" :key="`hot-${item}`" type="button" @mousedown.prevent @click="useSuggestion(item)">
              {{ item }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="header-actions">
      <el-button class="ai-entry desktop-only" type="primary" @click="openAiDrawer">
        <el-icon><MagicStick /></el-icon>
        AI助手
      </el-button>

      <button class="user-entry hover-lift" @click="handleUserClick">
        <el-avatar :src="userStore.displayAvatar" :size="30" />
        <span class="desktop-only">{{ userStore.displayName }}</span>
      </button>
    </div>
  </header>

  <el-dialog v-model="cityDialogVisible" title="选择位置" width="360px">
    <button
      class="current-location-item hover-lift"
      :class="{ active: Boolean(userStore.userLocation) }"
      :disabled="userStore.locating"
      @click="useCurrentLocation"
    >
      <el-icon><Aim /></el-icon>
      <span>
        <strong>{{ userStore.locating ? '正在定位...' : '使用当前位置' }}</strong>
        <small>{{ userStore.userLocation ? userStore.locationSubtitle : '用于附近推荐和地图路线起点' }}</small>
      </span>
    </button>
    <div class="city-list">
      <button
        v-for="city in cities"
        :key="city"
        class="city-item hover-lift"
        :class="{ active: city === userStore.city }"
        @click="selectCity(city)"
      >
        {{ city }}
      </button>
    </div>
  </el-dialog>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { Aim, ArrowDown, Location, MagicStick, Search } from '@element-plus/icons-vue';
import { useAiStore } from '@/store/ai';
import { useUserStore } from '@/store/user';
import { searchHistoryApi } from '@/api/modules/search-history';

const props = defineProps({
  keyword: {
    type: String,
    default: ''
  },
  cities: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['update:keyword', 'search']);

const router = useRouter();
const userStore = useUserStore();
const aiStore = useAiStore();
const cityDialogVisible = ref(false);
const keywordModel = ref(props.keyword);
const searchPanelVisible = ref(false);
const searchHistory = ref([]);
const hotKeywords = ref([]);
const hasSearchSuggestions = computed(() => searchHistory.value.length || hotKeywords.value.length);

watch(
  () => props.keyword,
  (value) => {
    keywordModel.value = value;
  }
);

async function emitSearch() {
  const keyword = keywordModel.value.trim();
  keywordModel.value = keyword;
  if (keyword) {
    await searchHistoryApi.record(keyword).catch(() => {});
    await loadSearchSuggestions();
  }
  searchPanelVisible.value = false;
  emit('update:keyword', keyword);
  emit('search', keyword);
}

async function selectCity(city) {
  userStore.clearCurrentLocation();
  userStore.setCity(city);
  cityDialogVisible.value = false;
  await emitSearch();
}

async function useCurrentLocation() {
  try {
    await userStore.useCurrentLocation();
    cityDialogVisible.value = false;
    await emitSearch();
    ElMessage.success('已按当前位置刷新附近门店');
  } catch (error) {
    ElMessage.warning(error?.message || '定位失败，请稍后重试');
  }
}

function openAiDrawer() {
  aiStore.openDrawer();
}

async function openSearchPanel() {
  searchPanelVisible.value = true;
  await loadSearchSuggestions();
}

function closeSearchPanelLater() {
  window.setTimeout(() => {
    searchPanelVisible.value = false;
  }, 150);
}

async function loadSearchSuggestions() {
  const [history, hot] = await Promise.all([
    userStore.isLoggedIn ? searchHistoryApi.mine().catch(() => []) : Promise.resolve([]),
    searchHistoryApi.hot().catch(() => [])
  ]);
  searchHistory.value = Array.isArray(history) ? history : [];
  hotKeywords.value = Array.isArray(hot) ? hot : [];
}

async function useSuggestion(keyword) {
  keywordModel.value = keyword;
  await emitSearch();
}

async function clearSearchHistory() {
  await searchHistoryApi.clearMine().catch(() => {});
  searchHistory.value = [];
}

function handleUserClick() {
  if (userStore.isLoggedIn) {
    router.push('/profile');
    return;
  }
  userStore.openLoginDialog();
}
</script>

<style scoped lang="scss">
.app-header {
  position: sticky;
  top: 12px;
  z-index: 15;
  display: grid;
  grid-template-columns: 150px 1fr auto;
  gap: 12px;
  padding: 14px;
  margin: 12px 0 18px;
}

.location-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 999px;
  background: #fff7f0;
  color: var(--dp-primary);
  cursor: pointer;
  font-weight: 600;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: 999px;
  box-shadow: none;
  background: #f6f6f6;
}

.search-box {
  position: relative;
  min-width: 0;
}

.search-suggest-panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 30;
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 18px 45px rgba(0, 0, 0, 0.09);
}

.suggest-block { display: grid; gap: 10px; }

.suggest-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #999;
  font-size: 13px;
}

.suggest-title button {
  border: none;
  background: transparent;
  color: var(--dp-primary);
  cursor: pointer;
}

.suggest-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.suggest-tags button {
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid #f0e2d8;
  border-radius: 999px;
  background: #fff8f2;
  color: #7a4a28;
  cursor: pointer;
}

.search-button {
  width: 28px;
  height: 28px;
  color: var(--dp-primary);
}

.header-actions {
  display: flex;
  gap: 10px;
}

.ai-entry {
  border-radius: 999px;
}

.user-entry {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px 6px 6px;
  border: none;
  border-radius: 999px;
  background: #fff7f0;
  color: #333;
  cursor: pointer;
}

.city-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.current-location-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-bottom: 14px;
  padding: 12px 14px;
  text-align: left;
  border: 1px solid #eee;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
}

.current-location-item span {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.current-location-item small {
  overflow-wrap: anywhere;
  color: #888;
}

.current-location-item.active {
  color: var(--dp-primary);
  border-color: rgba(255, 103, 0, 0.35);
  background: #fff4eb;
}

.city-item {
  padding: 12px 14px;
  border: 1px solid #eee;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
}

.city-item.active {
  color: var(--dp-primary);
  border-color: rgba(255, 103, 0, 0.35);
  background: #fff4eb;
}

@media (max-width: 767px) {
  .app-header {
    top: 0;
    grid-template-columns: 96px 1fr auto;
    margin: 0 0 12px;
    border-radius: 0 0 12px 12px;
  }

  .user-entry {
    padding-right: 6px;
  }
}
</style>
