import { defineStore } from 'pinia';
import { aiApi } from '@/api/modules/ai';
import { buildAiResponse } from '@/mock/handlers';
import { useUserStore } from '@/store/user';

const AI_STORAGE_KEY = 'hm-dianping-ai-store';

function resolveAiStorageKey() {
  return `${AI_STORAGE_KEY}:${localStorage.getItem('hm-dianping-token') || 'guest'}`;
}
const DEFAULT_WELCOME_CONTENT = '你好呀，我是 AI 美食助手。你可以让我推荐附近美食、分析店铺菜品、生成探店攻略，也可以询问路线和天气相关建议。';
const AI_STREAM_WAIT_MS = 75000;
const AI_POLL_INTERVAL_MS = 1500;
const AI_POLL_ATTEMPTS = 50;

function createWelcomeMessage() {
  return {
    id: Date.now(),
    role: 'assistant',
    content: DEFAULT_WELCOME_CONTENT
  };
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(resolveAiStorageKey());
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function wait(duration) {
  return new Promise((resolve) => setTimeout(resolve, duration));
}

function buildPrompt(message, currentShop) {
  if (!currentShop) {
    return message;
  }
  const lines = [
    `当前店铺ID=${currentShop.id}`,
    `店铺名称：${currentShop.name}`,
    `店铺地址：${currentShop.address}`,
    `人均：${currentShop.price}`
  ];
  const shopX = Number(currentShop.x);
  const shopY = Number(currentShop.y);
  if (Number.isFinite(shopX) && Number.isFinite(shopY)) {
    lines.push(`店铺坐标：shopX=${shopX}, shopY=${shopY}`);
  }
  lines.push(`用户问题：${message}`);
  return lines.join('\n');
}

function resolveUserLocation() {
  const userStore = useUserStore();
  const location = userStore.effectiveLocation;
  return location ? { x: location.x, y: location.y } : {};
}

function resolveLocationLabel() {
  const userStore = useUserStore();
  const location = userStore.effectiveLocation;
  if (location?.source === 'browser') {
    return '我的当前位置';
  }
  return `${userStore.city || '当前城市'}当前位置`;
}

function toRecommendCards(items = []) {
  return items.map((item) => ({
    shopId: Number(item.shopId) || null,
    name: item.shopName || `店铺 ${item.shopId}`,
    score: item.rating || item.score || '暂无评分',
    price: item.avgPrice || 0,
    distanceMeters: Number.isFinite(Number(item.distanceMeters)) ? Number(item.distanceMeters) : null,
    reason: item.reason || [item.area, item.address, item.openHours].filter(Boolean).join(' ｜ ')
  }));
}

function buildIndexRebuildReply(result, label = 'AI 知识索引') {
  const status = result?.success ? '完成' : '未完成';
  const lines = [
    `${label}重建${status}。`,
    result?.message,
    `知识文档：${result?.knowledgeCount ?? 0} 条`,
    `店铺画像：${result?.shopProfileCount ?? 0} 条`,
    `探店笔记：${result?.blogReviewCount ?? 0} 条`
  ];
  return lines.filter(Boolean).join('\n');
}

function buildInsightReply(shop, insight) {
  const featuredLabel = Number(shop?.typeId) === 1 ? '招牌推荐' : '热门项目';
  const lines = [
    `${shop?.name || '这家店'}推荐概览：`,
    insight?.summary || 'AI 已返回分析结果。'
  ];

  if (insight?.signatureDishes?.length) {
    lines.push(`${featuredLabel}：${insight.signatureDishes.join('、')}`);
  }
  if (insight?.environmentSummary) {
    lines.push(`环境：${insight.environmentSummary}`);
  }
  if (insight?.serviceSummary) {
    lines.push(`服务：${insight.serviceSummary}`);
  }
  if (insight?.suitableCrowd) {
    lines.push(`适合人群：${insight.suitableCrowd}`);
  }
  if (insight?.riskTips?.length) {
    lines.push(`提醒：${insight.riskTips.join('；')}`);
  }
  if (insight?.sampleSizeNotice) {
    lines.push(`样本说明：${insight.sampleSizeNotice}`);
  }

  return lines.filter(Boolean).join('\n\n');
}

function extractErrorMessage(error) {
  return error?.message || 'AI 服务暂时不可用，请稍后再试';
}

function shouldFallbackToMock(error) {
  const message = extractErrorMessage(error).toLowerCase();
  return [
    'network error',
    'failed to fetch',
    'timeout',
    '建立 ai 流式连接失败',
    'waiting ai',
    'stream',
    '服务器异常',
    '429',
    'quota',
    'insufficient_quota',
    'exceeded your current quota',
    'rate limit',
    '额度不足',
    '触发限流',
    '模型服务',
    'api key 无效'
  ].some((keyword) => message.includes(keyword));
}

function isConversationAccessError(error) {
  const message = extractErrorMessage(error);
  return message.includes('会话无权限访问') || message.includes('会话不存在或无权限访问');
}

function normalizeConversation(item) {
  return {
    id: Number(item?.id) || Date.now(),
    title: item?.title || '新会话',
    scene: item?.scene || 'MULTI_AGENT',
    createdTime: item?.createdTime || '',
    updatedTime: item?.updatedTime || item?.createdTime || ''
  };
}

function sanitizeConsumerMessage(message) {
  const content = String(message?.content || '')
    .replace(/根据当前平台真实店铺数据/g, '根据当前平台门店数据')
    .replace(/推荐文案、店铺卡片和后续地图导航均使用同一批店铺数据。/g, '可进入门店详情查看位置并打开地图路线。');
  return {
    ...message,
    content
  };
}

function normalizeMessages(messages = []) {
  const list = messages
    .filter((item) => item && item.role !== 'tool')
    .map((item) => sanitizeConsumerMessage({
      id: Number(item.id) || Date.now() + Math.random(),
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: item.content || '',
      createdTime: item.createdTime
    }));
  return list.length ? list : [createWelcomeMessage()];
}

/**
 * AI 助手状态：
 * 1. 优先走后端 AI 聊天接口
 * 2. 快捷入口优先命中后端专用推荐/分析接口
 * 3. 对话接口优先使用 SSE 流式接收，失败后降级轮询
 * 4. 支持新建会话、查看历史会话、切换历史消息
 * 5. 后端不可用时降级到本地 mock，并持久化当前聊天窗口
 */
export const useAiStore = defineStore('ai', {
  state: () => {
    const persisted = loadPersistedState();
    return {
      drawerVisible: false,
      currentShopContext: null,
      pending: false,
      conversationId: persisted?.conversationId || null,
      conversationOwnerId: Number(persisted?.conversationOwnerId) || null,
      conversations: [],
      history: persisted?.history?.length ? persisted.history.map(sanitizeConsumerMessage) : [createWelcomeMessage()],
      mode: persisted?.mode || 'backend'
    };
  },
  getters: {
    currentConversationTitle(state) {
      return state.conversations.find((item) => Number(item.id) === Number(state.conversationId))?.title || '当前会话';
    }
  },
  actions: {
    syncState() {
      localStorage.setItem(
        resolveAiStorageKey(),
        JSON.stringify({
          conversationId: this.conversationId,
          conversationOwnerId: this.conversationOwnerId,
          history: this.history,
          mode: this.mode
        })
      );
    },
    syncConversationScope(userId) {
      const nextOwnerId = Number(userId) || null;
      if (!nextOwnerId || this.conversationOwnerId === nextOwnerId) {
        return;
      }
      this.conversationId = null;
      this.conversationOwnerId = nextOwnerId;
      this.conversations = [];
      this.history = [createWelcomeMessage()];
      this.mode = 'backend';
      this.syncState();
    },
    discardStaleConversation() {
      const staleId = Number(this.conversationId);
      this.conversationId = null;
      if (staleId) {
        this.conversations = this.conversations.filter((item) => Number(item.id) !== staleId);
      }
      this.syncState();
    },
    openDrawer() {
      this.drawerVisible = true;
      void this.bootstrapConversations();
    },
    closeDrawer() {
      this.drawerVisible = false;
    },
    setCurrentShop(shop) {
      this.currentShopContext = shop || null;
    },
    pushMessage(message) {
      this.history.push(message);
      this.syncState();
    },
    updateMessageContent(messageId, content) {
      this.history = this.history.map((item) => (item.id === messageId ? { ...item, content } : item));
      this.syncState();
    },
    replaceLoadingMessage(messageId, message) {
      this.history = this.history.filter((item) => item.id !== messageId);
      this.history.push(message);
      this.syncState();
    },
    clearHistory() {
      this.conversationId = null;
      this.history = [{
        id: Date.now(),
        role: 'assistant',
        content: '当前聊天窗口已重置，你可以开始一个新问题。历史会话仍可在会话列表中查看。'
      }];
      this.syncState();
    },
    ensureLoggedIn() {
      const userStore = useUserStore();
      if (userStore.isLoggedIn) {
        this.syncConversationScope(userStore.profile?.id);
        return true;
      }
      userStore.openLoginDialog();
      this.pushMessage({
        id: Date.now(),
        role: 'assistant',
        content: '请先登录后再使用 AI 助手，登录后可以保存和切换历史会话。'
      });
      return false;
    },
    async bootstrapConversations() {
      const userStore = useUserStore();
      if (!userStore.isLoggedIn) {
        this.conversations = [];
        return;
      }
      this.syncConversationScope(userStore.profile?.id);
      await this.loadConversations();
      if (this.conversationId) {
        await this.switchConversation(this.conversationId, { refreshList: false, silent: true });
      }
    },
    async loadConversations() {
      const userStore = useUserStore();
      if (!userStore.isLoggedIn) {
        this.conversations = [];
        return [];
      }
      this.syncConversationScope(userStore.profile?.id);
      const list = await aiApi.listConversations().catch(() => []);
      this.conversations = (list || []).map(normalizeConversation);
      if (this.conversationId && !this.conversations.some((item) => Number(item.id) === Number(this.conversationId))) {
        this.conversationId = null;
      }
      this.syncState();
      return this.conversations;
    },
    async startNewConversation() {
      const userStore = useUserStore();
      if (this.pending) {
        return;
      }
      if (!userStore.isLoggedIn) {
        userStore.openLoginDialog();
        return;
      }
      this.syncConversationScope(userStore.profile?.id);
      const conversation = normalizeConversation(await aiApi.createConversation());
      this.conversationId = conversation.id;
      this.history = [createWelcomeMessage()];
      this.mode = 'backend';
      this.conversations = [conversation, ...this.conversations.filter((item) => Number(item.id) !== Number(conversation.id))];
      this.syncState();
    },
    async switchConversation(conversationId, { refreshList = true, silent = false } = {}) {
      const userStore = useUserStore();
      if (this.pending) {
        return;
      }
      if (!userStore.isLoggedIn) {
        if (!silent) {
          userStore.openLoginDialog();
        }
        return;
      }
      this.syncConversationScope(userStore.profile?.id);
      const messages = await aiApi.getMessages(conversationId);
      this.conversationId = Number(conversationId);
      this.history = normalizeMessages(messages || []);
      this.mode = 'backend';
      if (refreshList) {
        await this.loadConversations();
      }
      this.syncState();
    },
    async ensureConversation() {
      const userStore = useUserStore();
      if (!userStore.isLoggedIn) {
        throw new Error('当前未登录');
      }
      this.syncConversationScope(userStore.profile?.id);
      if (this.conversationId) {
        try {
          await aiApi.getMessages(this.conversationId);
          return this.conversationId;
        } catch (error) {
          if (!isConversationAccessError(error)) {
            throw error;
          }
          this.discardStaleConversation();
        }
      }
      const conversation = normalizeConversation(await aiApi.createConversation());
      this.conversationId = conversation.id;
      this.conversationOwnerId = Number(userStore.profile?.id) || null;
      this.conversations = [conversation, ...this.conversations.filter((item) => Number(item.id) !== Number(conversation.id))];
      this.syncState();
      return this.conversationId;
    },
    async refreshConversationList() {
      await this.loadConversations();
    },
    async sendQuickScene(scene) {
      const action = scene?.trim();
      if (!action) {
        return;
      }
      const userStore = useUserStore();
      const city = userStore.city || '当前城市';
      const locationLabel = resolveLocationLabel();
      if (action === '推荐附近美食') {
        return this.sendRecommend();
      }
      if (action === '推荐门店项目' || action === '推荐商家菜品') {
        if (!this.currentShopContext) {
          return this.sendRecommend(`${locationLabel}附近门店推荐，请说明每家店最值得体验的菜品或服务项目`);
        }
        return this.sendShopInsight(this.currentShopContext);
      }
      if (action === '生成探店攻略') {
        const prompt = this.currentShopContext
          ? `请围绕 ${this.currentShopContext.name} 生成一份探店攻略，包含适合人群、到店时间、推荐菜品和避坑提醒。`
          : `请生成一份${city}半日美食探店攻略，包含路线顺序、店铺类型、预算和注意事项。`;
        return this.sendMessage(prompt, { currentShop: this.currentShopContext });
      }
      if (action === '路线规划建议') {
        const prompt = this.currentShopContext
          ? `请规划从${locationLabel}去 ${this.currentShopContext.name} 的路线建议，并说明周边还能顺路逛什么。`
          : `请基于${locationLabel}规划一条适合半天的美食路线，尽量少绕路。`;
        return this.sendMessage(prompt, { currentShop: this.currentShopContext });
      }
      if (action === '天气用餐建议') {
        const weatherLocation = userStore.effectiveLocation?.source === 'browser' ? '我的当前位置' : city;
        const prompt = this.currentShopContext
          ? `请查询${weatherLocation}今天的实时天气，并结合 ${this.currentShopContext.name} 的特点，给我是否适合去、穿搭和排队建议。`
          : `请查询${weatherLocation}今天的实时天气，说明温度、体感、降水概率和风力，并推荐适合吃什么以及适合室内还是户外探店。`;
        return this.sendMessage(prompt, { currentShop: this.currentShopContext });
      }
      if (action === '预订建议') {
        const prompt = this.currentShopContext
          ? `如果我准备去 ${this.currentShopContext.name} 用餐，请给我一份预约时间、人数和点单建议。`
          : '请给我一份通用的餐厅预订建议。';
        return this.sendMessage(prompt, { currentShop: this.currentShopContext });
      }
      if (action === '解答美食问题') {
        return this.sendMessage('火锅蘸料怎么调更好吃？');
      }
      return this.sendMessage(action, { currentShop: this.currentShopContext });
    },
    async sendRecommend(query) {
      if (!this.ensureLoggedIn() || this.pending) {
        return;
      }

      const finalQuery = query?.trim() || `${resolveLocationLabel()}附近美食推荐`;
      const loadingId = Date.now() + 1;
      this.pending = true;
      this.pushMessage({ id: Date.now(), role: 'user', content: finalQuery });
      this.pushMessage({ id: loadingId, role: 'assistant', content: '正在为你检索附近值得去的店铺...' });

      try {
        await wait(AI_POLL_INTERVAL_MS);
        const result = await aiApi.recommend({ query: finalQuery, topK: 3, ...resolveUserLocation() });
        this.mode = 'backend';
        const content = [result?.summary, result?.missingInfoNotice].filter(Boolean).join('\n\n') || 'AI 已返回推荐结果。';
        this.replaceLoadingMessage(loadingId, {
          id: Date.now() + 2,
          role: 'assistant',
          content,
          cards: toRecommendCards(result?.items || [])
        });
      } catch (error) {
        if (!shouldFallbackToMock(error)) {
          this.mode = 'backend';
          this.replaceLoadingMessage(loadingId, {
            id: Date.now() + 2,
            role: 'assistant',
            content: extractErrorMessage(error)
          });
        } else {
          const fallback = buildAiResponse(finalQuery, this.currentShopContext);
          this.mode = 'mock';
          this.replaceLoadingMessage(loadingId, {
            id: Date.now() + 2,
            role: 'assistant',
          content: `${fallback.content}\n\n（提示：AI 推荐暂时不可用，以上为基础建议）`,
            cards: fallback.cards || []
          });
        }
      } finally {
        this.pending = false;
        this.syncState();
      }
    },
    async sendShopInsight(shop = this.currentShopContext) {
      if (!shop) {
        return this.sendMessage('这家门店有哪些值得体验的菜品或服务项目');
      }
      if (!this.ensureLoggedIn() || this.pending) {
        return;
      }

      const loadingId = Date.now() + 1;
      const question = Number(shop.typeId) === 1
        ? `这家店什么菜好吃（${shop.name}）`
        : `这家门店有哪些值得体验的项目（${shop.name}）`;
      this.pending = true;
      this.setCurrentShop(shop);
      this.pushMessage({ id: Date.now(), role: 'user', content: question });
      this.pushMessage({ id: loadingId, role: 'assistant', content: '正在结合当前店铺信息生成推荐...' });

      try {
        await wait(1200);
        const insight = await aiApi.analyzeShop(shop.id);
        this.mode = 'backend';
        this.replaceLoadingMessage(loadingId, {
          id: Date.now() + 2,
          role: 'assistant',
          content: buildInsightReply(shop, insight)
        });
      } catch (error) {
        if (!shouldFallbackToMock(error)) {
          this.mode = 'backend';
          this.replaceLoadingMessage(loadingId, {
            id: Date.now() + 2,
            role: 'assistant',
            content: extractErrorMessage(error)
          });
        } else {
          const fallback = buildAiResponse(question, shop);
          this.mode = 'mock';
          this.replaceLoadingMessage(loadingId, {
            id: Date.now() + 2,
            role: 'assistant',
            content: `${fallback.content}\n\n（提示：AI 店铺分析暂时不可用，以上为基础建议）`,
            cards: fallback.cards || []
          });
        }
      } finally {
        this.pending = false;
        this.syncState();
      }
    },
    async rebuildAllIndexes() {
      if (!this.ensureLoggedIn() || this.pending) {
        return;
      }
      const loadingId = Date.now() + 1;
      this.pending = true;
      this.pushMessage({ id: Date.now(), role: 'user', content: '重建 AI 知识索引' });
      this.pushMessage({ id: loadingId, role: 'assistant', content: '正在重建 AI 知识索引，请稍候...' });
      try {
        const result = await aiApi.rebuildAll();
        this.replaceLoadingMessage(loadingId, {
          id: Date.now() + 2,
          role: 'assistant',
          content: buildIndexRebuildReply(result)
        });
      } catch (error) {
        this.replaceLoadingMessage(loadingId, {
          id: Date.now() + 2,
          role: 'assistant',
          content: `索引重建失败：${extractErrorMessage(error)}`
        });
      } finally {
        this.pending = false;
        this.syncState();
      }
    },
    async rebuildCurrentShopIndex(shop = this.currentShopContext) {
      if (!shop?.id) {
        this.pushMessage({
          id: Date.now(),
          role: 'assistant',
          content: '请先进入某个店铺详情页，再重建当前店铺索引。'
        });
        return;
      }
      if (!this.ensureLoggedIn() || this.pending) {
        return;
      }
      const loadingId = Date.now() + 1;
      this.pending = true;
      this.pushMessage({ id: Date.now(), role: 'user', content: `重建 ${shop.name || `店铺 ${shop.id}`} 的 AI 索引` });
      this.pushMessage({ id: loadingId, role: 'assistant', content: '正在重建当前店铺索引，请稍候...' });
      try {
        const result = await aiApi.rebuildShop(shop.id);
        this.replaceLoadingMessage(loadingId, {
          id: Date.now() + 2,
          role: 'assistant',
          content: buildIndexRebuildReply(result, shop.name || '当前店铺索引')
        });
      } catch (error) {
        this.replaceLoadingMessage(loadingId, {
          id: Date.now() + 2,
          role: 'assistant',
          content: `当前店铺索引重建失败：${extractErrorMessage(error)}`
        });
      } finally {
        this.pending = false;
        this.syncState();
      }
    },
    async sendMessage(content, extra = {}) {
      const message = content?.trim();
      if (!message || this.pending) {
        return;
      }
      if (!this.ensureLoggedIn()) {
        return;
      }

      this.pending = true;
      this.pushMessage({ id: Date.now(), role: 'user', content: message });

      const loadingId = Date.now() + 1;
      this.pushMessage({ id: loadingId, role: 'assistant', content: '正在思考中，请稍候...' });

      try {
        await wait(1200);
        const reply = await this.askBackend(message, extra.currentShop || this.currentShopContext, loadingId);
        this.replaceLoadingMessage(loadingId, reply);
        await this.refreshConversationList();
      } catch (error) {
        if (!shouldFallbackToMock(error)) {
          this.mode = 'backend';
          this.replaceLoadingMessage(loadingId, {
            id: Date.now() + 2,
            role: 'assistant',
            content: extractErrorMessage(error)
          });
        } else {
          this.mode = 'mock';
          const fallback = buildAiResponse(message, extra.currentShop || this.currentShopContext);
          this.replaceLoadingMessage(loadingId, {
            id: Date.now() + 2,
            role: 'assistant',
          content: `${fallback.content}\n\n（提示：AI 服务暂时不可用，以上为基础建议）`,
            cards: fallback.cards || []
          });
        }
      } finally {
        this.pending = false;
        this.syncState();
      }
    },
    async askBackend(message, currentShop, loadingId, retryOnStaleConversation = true) {
      try {
        const conversationId = await this.ensureConversation();
        const beforeMessages = await aiApi.getMessages(conversationId);
        const lastAssistantId = Math.max(0, ...beforeMessages.filter((item) => item.role === 'assistant').map((item) => Number(item.id) || 0));
        const prompt = buildPrompt(message, currentShop);

        try {
          const streamedReply = await this.askBackendByStream({ conversationId, prompt, lastAssistantId, loadingId });
          this.mode = 'backend';
          return streamedReply;
        } catch (error) {
          if (isConversationAccessError(error)) {
            throw error;
          }
          const pollingReply = await this.waitAssistantByPolling({
            conversationId,
            prompt,
            lastAssistantId,
            loadingId,
            shouldSend: error?.chatSent !== true
          });
          this.mode = 'backend';
          return pollingReply;
        }
      } catch (error) {
        if (retryOnStaleConversation && isConversationAccessError(error)) {
          this.discardStaleConversation();
          return this.askBackend(message, currentShop, loadingId, false);
        }
        throw error;
      }
    },
    async askBackendByStream({ conversationId, prompt, lastAssistantId, loadingId }) {
      const abortController = new AbortController();
      let chatSent = false;

      try {
        const replyPromise = new Promise((resolve, reject) => {
          let resolved = false;
          let streamingStarted = false;
          let streamingBuffer = '';

          aiApi.streamConversation(conversationId, {
            signal: abortController.signal,
            onEvent: (event) => {
              const payload = event?.data?.payload ?? event?.data ?? {};
              if (event.event === 'status') {
                if (!streamingStarted) {
                  const detail = payload.detail || payload.status || 'AI 正在处理中...';
                  this.updateMessageContent(loadingId, `正在思考中，请稍候...\n${detail}`);
                }
                return;
              }

              if (event.event === 'answer_delta') {
                streamingStarted = true;
                streamingBuffer += payload.delta || '';
                this.updateMessageContent(loadingId, streamingBuffer || 'AI 正在输出中...');
                return;
              }

              if (event.event === 'answer_done' && !resolved) {
                resolved = true;
                abortController.abort();
                resolve({
                  id: Number(payload.messageId) || Date.now() + 2,
                  role: 'assistant',
                  content: payload.content || streamingBuffer || 'AI 已返回结果，但内容为空。'
                });
                return;
              }

              if (event.event === 'message') {
                const assistantId = Number(payload.id) || 0;
                if (payload.role === 'assistant' && assistantId > lastAssistantId && !resolved && !streamingStarted) {
                  resolved = true;
                  abortController.abort();
                  resolve({
                    id: assistantId || Date.now() + 2,
                    role: 'assistant',
                    content: payload.content || 'AI 已返回结果，但内容为空。'
                  });
                }
                return;
              }

              if (event.event === 'error' && !resolved) {
                resolved = true;
                abortController.abort();
                reject(new Error(payload.detail || 'AI 流式处理失败'));
              }
            }
          }).catch((error) => {
            if (!resolved && error?.name !== 'AbortError') {
              resolved = true;
              reject(error);
            }
          });
        });

        await aiApi.chat({ conversationId, content: prompt, ...resolveUserLocation() });
        chatSent = true;

        return await Promise.race([
          replyPromise,
          wait(AI_STREAM_WAIT_MS).then(() => {
            throw new Error('等待 AI 流式回复超时');
          })
        ]);
      } catch (error) {
        error.chatSent = chatSent;
        throw error;
      } finally {
        abortController.abort();
      }
    },
    async waitAssistantByPolling({ conversationId, prompt, lastAssistantId, loadingId, shouldSend = true }) {
      if (shouldSend) {
        await aiApi.chat({ conversationId, content: prompt, ...resolveUserLocation() });
      }

      for (let attempt = 0; attempt < AI_POLL_ATTEMPTS; attempt += 1) {
      this.updateMessageContent(loadingId, `正在思考中，请稍候...\n正在等待回复（第 ${attempt + 1} 次检查）`);
        await wait(1200);
        const messages = await aiApi.getMessages(conversationId);
        const latestAssistant = [...messages]
          .reverse()
          .find((item) => item.role === 'assistant' && (Number(item.id) || 0) > lastAssistantId);

        if (latestAssistant) {
          return {
            id: Number(latestAssistant.id) || Date.now() + 2,
            role: 'assistant',
            content: latestAssistant.content || 'AI 已返回结果，但内容为空。'
          };
        }
      }

      throw new Error('等待 AI 回复超时');
    }
  }
});
