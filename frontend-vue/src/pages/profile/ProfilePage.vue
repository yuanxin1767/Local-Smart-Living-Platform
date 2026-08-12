<template>
  <div class="page-shell">
    <div class="page-container">
      <section v-if="!userStore.isLoggedIn" class="empty-login card-panel">
        <h2>登录后查看个人中心</h2>
        <p>登录后可查看收藏、订单、足迹和历史会话。</p>
        <el-button type="primary" @click="userStore.openLoginDialog()">立即登录</el-button>
      </section>

      <template v-else>
        <section class="profile-top card-panel">
          <div class="user-base">
            <el-avatar :src="profile.avatar" :size="88" />
            <div>
              <h1>{{ profile.nickname }}</h1>
              <p>欢迎回来，今天也去发现一家值得安利的宝藏店铺吧。</p>
            </div>
          </div>
          <div class="profile-actions">
            <el-button :type="signedToday ? 'success' : 'default'" :disabled="signedToday" @click="signToday">
              {{ signedToday ? `今日已签到（已连续 ${userStore.signCount} 天）` : '今日签到' }}
            </el-button>
            <el-button @click="openPanel('publish')">发布笔记</el-button>
            <el-button type="success" :loading="profileRecommendLoading" @click="openProfileRecommend">AI 个性推荐</el-button>
            <el-button type="primary" @click="userStore.logout()">退出登录</el-button>
          </div>
        </section>

        <section class="stats-grid">
          <button v-for="item in stats" :key="item.key" class="stat-card card-panel hover-lift" @click="openPanel(item.key)">
            <strong>{{ item.value }}</strong>
            <span>{{ item.title }}</span>
          </button>
        </section>

        <section class="card-panel menu-panel">
          <div class="section-title">
            <h2>常用功能</h2>
            <p>管理你的收藏、足迹、订单和内容</p>
          </div>
          <div class="menu-list">
            <button
              v-for="entry in menuEntries"
              :key="entry.key"
              class="menu-item hover-lift"
              @click="openPanel(entry.key)"
            >
              <span>{{ entry.title }}</span>
              <el-icon><ArrowRight /></el-icon>
            </button>
          </div>
        </section>

        <section class="card-panel blog-panel">
          <div class="section-title">
            <h2>我的笔记</h2>
            <p>查看和管理你发布的探店内容</p>
          </div>
          <div class="my-blog-list">
            <article v-for="blog in myBlogs" :key="blog.id" class="my-blog-item hover-lift">
              <div class="blog-main">
                <strong>{{ blog.title || '无标题笔记' }}</strong>
                <p>{{ blog.content || '暂无内容' }}</p>
                <div class="blog-meta">
                  <span>点赞 {{ blog.liked || 0 }}</span>
                  <span>评论 {{ blog.comments || 0 }}</span>
                  <span>店铺ID {{ blog.shopId || '-' }}</span>
                </div>
              </div>
              <div class="blog-actions">
                <el-button size="small" @click="viewBlog(blog)">查看详情</el-button>
                <el-button v-if="blog.shopId" size="small" type="primary" @click="goShop(blog.shopId)">去店铺</el-button>
              </div>
            </article>
            <div v-if="!myBlogs.length" class="empty-block">当前还没有发布笔记</div>
          </div>
        </section>
      </template>
    </div>

    <BottomNav current-tab="profile" />

    <el-dialog v-model="dialogs.favorites" title="我的收藏" width="760px">
      <div class="compare-toolbar">
        <span>已选择 {{ compareSelection.length }}/4 家用于对比</span>
        <div>
          <el-button size="small" :disabled="!compareSelection.length" @click="clearCompareSelection">清空</el-button>
          <el-button
            size="small"
            type="primary"
            :disabled="compareSelection.length < 2"
            :loading="shopCompareLoading"
            @click="compareSelectedShops"
          >
            AI 对比
          </el-button>
        </div>
      </div>
      <div class="dialog-list">
        <article v-for="shop in favoriteShops" :key="shop.id" class="panel-item hover-lift">
          <div>
            <strong>{{ shop.name }}</strong>
            <p>{{ shop.address }}</p>
            <span>评分 {{ shop.score }} ｜ 人均 ¥{{ shop.price }}</span>
          </div>
          <div class="panel-actions">
            <el-checkbox
              :model-value="isCompareSelected(shop.id)"
              :disabled="!isCompareSelected(shop.id) && compareSelection.length >= 4"
              @change="toggleCompareSelection(shop.id, $event)"
            >
              对比
            </el-checkbox>
            <el-button size="small" @click="goShop(shop.id)">查看店铺</el-button>
            <el-button size="small" type="danger" @click="removeFavorite(shop.id)">取消收藏</el-button>
          </div>
        </article>
        <div v-if="!favoriteShops.length" class="empty-block">当前还没有收藏店铺</div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.visits" title="浏览足迹" width="760px">
      <div class="compare-toolbar">
        <span>已选择 {{ compareSelection.length }}/4 家用于对比</span>
        <div>
          <el-button size="small" :disabled="!compareSelection.length" @click="clearCompareSelection">清空</el-button>
          <el-button
            size="small"
            type="primary"
            :disabled="compareSelection.length < 2"
            :loading="shopCompareLoading"
            @click="compareSelectedShops"
          >
            AI 对比
          </el-button>
        </div>
      </div>
      <div class="dialog-list">
        <article v-for="shop in visitedShops" :key="shop.id" class="panel-item hover-lift">
          <div>
            <strong>{{ shop.name }}</strong>
            <p>{{ shop.address }}</p>
            <span>评分 {{ shop.score }} ｜ 人均 ¥{{ shop.price }}</span>
          </div>
          <div class="panel-actions">
            <el-checkbox
              :model-value="isCompareSelected(shop.id)"
              :disabled="!isCompareSelected(shop.id) && compareSelection.length >= 4"
              @change="toggleCompareSelection(shop.id, $event)"
            >
              对比
            </el-checkbox>
            <el-button size="small" @click="goShop(shop.id)">查看店铺</el-button>
          </div>
        </article>
        <div v-if="!visitedShops.length" class="empty-block">当前还没有浏览足迹</div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.profileRecommend" title="AI 个性推荐" width="760px">
      <div class="ai-profile-box">
        <div class="ai-profile-toolbar">
          <el-button type="primary" :loading="profileRecommendLoading" @click="loadProfileRecommend">重新生成</el-button>
          <span>基于收藏、浏览足迹和当前城市生成</span>
        </div>
        <p v-if="profileRecommend?.missingInfoNotice" class="ai-notice">{{ profileRecommend.missingInfoNotice }}</p>
        <p class="ai-summary">
          {{ profileRecommend?.summary || '点击重新生成，让 AI 根据你的收藏和浏览足迹推荐店铺。' }}
        </p>
        <div class="dialog-list">
          <article v-for="item in profileRecommend?.items || []" :key="item.shopId" class="panel-item hover-lift">
            <div>
              <strong>{{ item.shopName }}</strong>
              <p>{{ item.reason || item.address }}</p>
              <span>评分 {{ item.rating || '-' }} ｜ 人均 ¥{{ item.avgPrice || '-' }} ｜ {{ item.area || '未知商圈' }}</span>
            </div>
            <div class="panel-actions">
              <el-button size="small" @click="goShop(item.shopId)">查看店铺</el-button>
            </div>
          </article>
          <div v-if="profileRecommend && !profileRecommend.items?.length" class="empty-block">当前没有可推荐的店铺数据</div>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.shopCompare" title="AI 店铺对比" width="760px">
      <div class="ai-profile-box">
        <div class="ai-profile-toolbar">
          <el-button type="primary" :loading="shopCompareLoading" @click="compareSelectedShops">重新对比</el-button>
          <span>最多选择 4 家店铺进行横向比较</span>
        </div>
        <p v-if="shopCompare?.missingInfoNotice" class="ai-notice">{{ shopCompare.missingInfoNotice }}</p>
        <p class="ai-summary">{{ shopCompare?.summary || '请选择至少两家店铺进行 AI 对比。' }}</p>
        <div class="dialog-list">
          <article v-for="item in shopCompare?.items || []" :key="item.shopId" class="panel-item hover-lift">
            <div>
              <strong>{{ item.shopName }}</strong>
              <p>{{ item.reason || item.address }}</p>
              <span>
                评分 {{ item.rating || '-' }} ｜ 人均 ¥{{ item.avgPrice || '-' }} ｜ 销量 {{ item.sold || 0 }} ｜ 评论 {{ item.comments || 0 }}
              </span>
            </div>
            <div class="panel-actions">
              <el-button size="small" @click="goShop(item.shopId)">查看店铺</el-button>
            </div>
          </article>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.orders" title="我的订单" width="760px">
      <p class="experience-notice">当前支付为本地体验流程，不会产生真实扣款。</p>
      <div class="dialog-list">
        <article v-for="order in userStore.orderHistory" :key="order.orderId" class="panel-item hover-lift">
          <div>
            <strong>{{ order.shopName || '未知店铺' }} ｜ {{ order.voucherTitle || '代金券订单' }}</strong>
            <p>订单ID：{{ order.orderId }} ｜ 支付金额 ¥{{ order.payAmount || '-' }}</p>
            <span>{{ formatOrderStatus(order.status) }} ｜ {{ formatTime(order.updateTime || order.createdTime) }}</span>
          </div>
          <div class="panel-actions">
            <el-button size="small" @click="refreshOrderStatus(order)">刷新状态</el-button>
            <el-button
              v-if="Number(order.status) === 1"
              size="small"
              type="primary"
              @click="simulateOrderPayment(order)"
            >
              体验支付
            </el-button>
            <el-button v-if="order.shopId" size="small" @click="goShop(order.shopId)">查看店铺</el-button>
            <el-button
              v-if="Number(order.status) === 1"
              size="small"
              type="danger"
              @click="cancelOrder(order.orderId)"
            >
              取消订单
            </el-button>
          </div>
        </article>
        <div v-if="!userStore.orderHistory.length" class="empty-block">当前还没有下单记录</div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.feed" title="关注流" width="760px">
      <div class="dialog-list">
        <article v-for="blog in followFeed" :key="blog.id" class="panel-item hover-lift">
          <div>
            <strong>{{ blog.title || '无标题笔记' }}</strong>
            <p>{{ blog.content || '暂无内容' }}</p>
            <span>{{ blog.name || '匿名用户' }} ｜ 点赞 {{ blog.liked || 0 }} ｜ 店铺ID {{ blog.shopId || '-' }}</span>
          </div>
          <div class="panel-actions">
            <el-button size="small" @click="viewBlog(blog)">查看详情</el-button>
            <el-button v-if="blog.shopId" size="small" @click="goShop(blog.shopId)">去店铺</el-button>
          </div>
        </article>
        <div v-if="!followFeed.length" class="empty-block">关注作者发布新笔记后，会在这里看到收件箱内容</div>
        <div class="feed-actions">
          <el-button size="small" @click="loadFollowFeed(true)">刷新关注流</el-button>
          <el-button size="small" :disabled="!feedCursor.hasMore" @click="loadFollowFeed(false)">加载更多</el-button>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.addresses" title="地址管理" width="640px">
      <div class="address-form">
        <el-input v-model="addressForm.contact" placeholder="联系人" />
        <el-input v-model="addressForm.phone" placeholder="手机号" />
        <el-input v-model="addressForm.detail" placeholder="详细地址，例如朝阳区国贸地铁站 A 口" />
        <el-button type="primary" @click="saveAddress">新增地址</el-button>
      </div>
      <div class="dialog-list compact-top">
        <article v-for="address in userStore.addressList" :key="address.id" class="panel-item hover-lift">
          <div>
            <strong>{{ address.contact }} {{ address.phone }}</strong>
            <p>{{ address.city }} {{ address.detail }}</p>
          </div>
          <div class="panel-actions">
            <el-button size="small" type="danger" @click="userStore.removeAddress(address.id)">删除</el-button>
          </div>
        </article>
        <div v-if="!userStore.addressList.length" class="empty-block">你还没有保存常用地址</div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.settings" title="设置" width="520px">
      <div class="setting-actions">
        <el-button @click="clearAiHistory">清空 AI 记录</el-button>
        <el-button @click="clearFavorites">清空收藏</el-button>
        <el-button @click="clearVisitHistory">清空足迹</el-button>
        <el-button @click="refreshOrders">刷新订单</el-button>
        <el-button type="danger" @click="userStore.logout()">退出登录</el-button>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.support" title="联系客服" width="520px">
      <div class="support-box">
        <p>当前为本地体验项目，暂未接入人工客服。</p>
        <p>如使用中遇到问题，请记录操作步骤和页面提示，便于定位。</p>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.reviews" title="我的评论" width="760px">
      <div class="dialog-list">
        <article v-for="comment in myComments" :key="comment.id" class="panel-item hover-lift">
          <div>
            <strong>{{ comment.content || '空评论' }}</strong>
            <p>评论于笔记ID：{{ comment.blogId }}</p>
            <span>{{ formatTime(comment.createTime) }}</span>
          </div>
          <div class="panel-actions">
            <el-button size="small" @click="viewBlogById(comment.blogId)">查看笔记</el-button>
          </div>
        </article>
        <div v-if="!myComments.length" class="empty-block">你还没有评论内容</div>
      </div>
    </el-dialog>

    <el-dialog v-model="dialogs.publish" title="发布笔记" width="640px" @close="resetBlogForm">
      <div class="publish-form">
        <el-input v-model="blogForm.shopId" placeholder="店铺ID（必填，可从店铺详情页查看或直接在店铺页发布）" />
        <el-input v-model="blogForm.title" placeholder="标题" />
        <div class="upload-row">
          <el-button size="small" :loading="uploadingImages" @click="triggerBlogImageUpload">上传图片</el-button>
          <span>也可以手动粘贴图片地址</span>
          <input ref="blogImageInput" class="hidden-file-input" type="file" accept="image/*" multiple @change="uploadBlogImages" />
        </div>
        <el-input v-model="blogForm.images" placeholder="图片地址，多个用英文逗号分隔" />
        <div v-if="blogImagePreview.length" class="detail-images preview-images">
          <img v-for="image in blogImagePreview" :key="image" :src="image" alt="笔记图片预览" />
        </div>
        <el-input
          v-model="blogForm.content"
          type="textarea"
          :rows="6"
          resize="none"
          placeholder="分享一下你的探店体验"
        />
        <div class="publish-actions">
          <el-button @click="resetBlogForm">重置</el-button>
          <el-button type="primary" :loading="publishing" @click="publishBlog">发布</el-button>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="blogDetailVisible" width="720px" class="blog-detail-dialog" destroy-on-close>
      <template #header>
        <div class="dialog-header" v-if="activeBlog">
          <div>
            <h3>{{ activeBlog.title || '无标题笔记' }}</h3>
            <p>点赞 {{ activeBlog.liked || 0 }} ｜ 评论 {{ activeBlog.comments || 0 }} ｜ 店铺ID {{ activeBlog.shopId || '-' }}</p>
          </div>
        </div>
      </template>
      <div v-if="activeBlog" class="detail-dialog-body">
        <div class="detail-images" v-if="activeBlog.imageList?.length">
          <img
            v-for="(image, index) in activeBlog.imageList"
            :key="`${image}-${index}`"
            :src="image"
            :alt="activeBlog.title"
          />
        </div>
        <p class="detail-content">{{ activeBlog.content || '暂无详细内容' }}</p>
        <CommonFollowPanel :user-id="activeBlog.userId" />
        <BlogCommentsPanel
          v-if="activeBlog?.id"
          :blog-id="activeBlog.id"
          :initial-count="Number(activeBlog.comments || 0)"
          @created="handleProfileBlogCommentCreated"
        />
        <div class="detail-footer-actions">
          <el-button v-if="activeBlog.shopId" @click="goShop(activeBlog.shopId)">去店铺</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { ArrowRight } from '@element-plus/icons-vue';
import BottomNav from '@/components/layout/BottomNav.vue';
import BlogCommentsPanel from '@/components/blog/BlogCommentsPanel.vue';
import CommonFollowPanel from '@/components/follow/CommonFollowPanel.vue';
import { profileApi } from '@/api/modules/profile';
import { blogApi } from '@/api/modules/blog';
import { blogCommentApi } from '@/api/modules/blog-comment';
import { aiApi } from '@/api/modules/ai';
import { paymentApi } from '@/api/modules/payment';
import { uploadApi } from '@/api/modules/upload';
import { shopVisitApi } from '@/api/modules/shop-visit';
import { useAiStore } from '@/store/ai';
import { useUserStore } from '@/store/user';
import { resolveImageList } from '@/utils/image';
import commentHotpot1 from '@/assets/images/comment-hotpot-1.svg';
import commentHotpot2 from '@/assets/images/comment-hotpot-2.svg';
import commentHotpot3 from '@/assets/images/comment-hotpot-3.svg';
import commentDessert1 from '@/assets/images/comment-dessert-1.svg';

const router = useRouter();
const userStore = useUserStore();
const aiStore = useAiStore();

const profile = ref({ avatar: '', nickname: '' });
const myBlogs = ref([]);
const myComments = ref([]);
const followFeed = ref([]);
const favoriteShops = ref([]);
const visitedShops = ref([]);
const profileRecommend = ref(null);
const shopCompare = ref(null);
const compareSelection = ref([]);
const publishing = ref(false);
const uploadingImages = ref(false);
const profileRecommendLoading = ref(false);
const shopCompareLoading = ref(false);
const blogDetailVisible = ref(false);
const activeBlog = ref(null);
const blogImageInput = ref(null);
const fallbackBlogImages = [commentHotpot1, commentHotpot2, commentHotpot3, commentDessert1];

const dialogs = reactive({
  favorites: false,
  visits: false,
  orders: false,
  addresses: false,
  settings: false,
  support: false,
  publish: false,
  reviews: false,
  feed: false,
  profileRecommend: false,
  shopCompare: false
});

const addressForm = reactive({ contact: '', phone: '', detail: '' });
const blogForm = reactive({ shopId: '', title: '', images: '', content: '' });
const feedCursor = reactive({ lastId: Date.now(), offset: 0, hasMore: true });

const signedToday = computed(() => Number(userStore.signCount) > 0);
const blogImagePreview = computed(() => parseImageList(blogForm.images).slice(0, 6));
const stats = computed(() => [
  { key: 'favorites', title: '我的收藏', value: userStore.favoriteShopIds.length },
  { key: 'visits', title: '浏览足迹', value: visitedShops.value.length },
  { key: 'orders', title: '我的订单', value: userStore.orderHistory.length },
  { key: 'reviews', title: '我的评论', value: myComments.value.length },
  { key: 'feed', title: '关注流', value: followFeed.value.length }
]);

const menuEntries = [
  { key: 'profileRecommend', title: 'AI 个性推荐' },
  { key: 'addresses', title: '地址管理' },
  { key: 'settings', title: '设置' },
  { key: 'support', title: '联系客服' }
];

watch(
  () => userStore.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) {
      loadProfile();
    }
  },
  { immediate: true }
);

async function loadProfile() {
  if (!userStore.isLoggedIn) return;
  const data = await profileApi.getProfile();
  profile.value = data.profile;
  const [blogs, comments] = await Promise.all([
    blogApi.getMy(1).catch(() => []),
    blogCommentApi.listMine(1).catch(() => [])
  ]);
  myBlogs.value = (blogs || []).map(normalizeBlog);
  myComments.value = (comments || []).map(normalizeComment);
  await Promise.all([
    userStore.refreshOrders(),
    loadVisitedShops()
  ]);
}

function parseImageList(images) {
  return resolveImageList(images, fallbackBlogImages, 6);
}

function normalizeBlog(blog) {
  return {
    ...blog,
    imageList: parseImageList(blog?.images)
  };
}

function normalizeComment(comment) {
  return {
    ...comment,
    liked: Number(comment?.liked || 0)
  };
}

async function signToday() {
  if (signedToday.value) {
    ElMessage.info('今日已经签到过了');
    return;
  }
  await userStore.signToday();
  ElMessage.success('签到成功');
}

async function openPanel(key) {
  if (key === 'favorites') {
    dialogs.favorites = true;
    await loadFavoriteShops();
    return;
  }
  if (key === 'orders') {
    dialogs.orders = true;
    await refreshOrders();
    return;
  }
  if (key === 'visits') {
    dialogs.visits = true;
    await loadVisitedShops();
    return;
  }
  if (key === 'reviews') {
    dialogs.reviews = true;
    return;
  }
  if (key === 'publish') {
    dialogs.publish = true;
    return;
  }
  if (key === 'feed') {
    dialogs.feed = true;
    await loadFollowFeed(true);
    return;
  }
  if (key === 'profileRecommend') {
    await openProfileRecommend();
    return;
  }
  dialogs[key] = true;
}

async function loadFollowFeed(refresh = false) {
  if (refresh) {
    followFeed.value = [];
    feedCursor.lastId = Date.now();
    feedCursor.offset = 0;
    feedCursor.hasMore = true;
  }
  if (!feedCursor.hasMore && !refresh) return;
  const result = await blogApi.getFollowFeed(feedCursor.lastId, feedCursor.offset).catch(() => null);
  const list = (result?.list || []).map(normalizeBlog);
  const existed = new Set(followFeed.value.map((item) => Number(item.id)));
  followFeed.value = [...followFeed.value, ...list.filter((item) => !existed.has(Number(item.id)))];
  if (list.length) {
    feedCursor.lastId = Number(result?.minTime || feedCursor.lastId);
    feedCursor.offset = Number(result?.offset || 0);
  } else {
    feedCursor.hasMore = false;
  }
}

async function loadFavoriteShops() {
  try {
    favoriteShops.value = await userStore.fetchFavoriteShops();
  } catch (error) {
    ElMessage.error(error?.message || '加载收藏失败');
  }
}

async function loadVisitedShops() {
  try {
    visitedShops.value = await shopVisitApi.list(1);
  } catch (error) {
    ElMessage.error(error?.message || '加载浏览足迹失败');
  }
}

async function openProfileRecommend() {
  dialogs.profileRecommend = true;
  if (!profileRecommend.value) {
    await loadProfileRecommend();
  }
}

async function loadProfileRecommend() {
  profileRecommendLoading.value = true;
  try {
    profileRecommend.value = await aiApi.profileRecommend(userStore.city);
  } catch (error) {
    ElMessage.error(error?.message || '生成个性推荐失败');
  } finally {
    profileRecommendLoading.value = false;
  }
}

function isCompareSelected(shopId) {
  return compareSelection.value.includes(Number(shopId));
}

function toggleCompareSelection(shopId, checked) {
  const targetId = Number(shopId);
  if (!Number.isFinite(targetId)) {
    return;
  }
  if (!checked) {
    compareSelection.value = compareSelection.value.filter((id) => id !== targetId);
    return;
  }
  if (compareSelection.value.includes(targetId)) {
    return;
  }
  if (compareSelection.value.length >= 4) {
    ElMessage.warning('最多选择 4 家店铺进行对比');
    return;
  }
  compareSelection.value = [...compareSelection.value, targetId];
}

function clearCompareSelection() {
  compareSelection.value = [];
  shopCompare.value = null;
}

async function compareSelectedShops() {
  if (compareSelection.value.length < 2) {
    ElMessage.warning('请至少选择 2 家店铺进行对比');
    return;
  }
  shopCompareLoading.value = true;
  try {
    shopCompare.value = await aiApi.compareShops(compareSelection.value);
    dialogs.favorites = false;
    dialogs.visits = false;
    dialogs.shopCompare = true;
  } catch (error) {
    ElMessage.error(error?.message || 'AI 店铺对比失败');
  } finally {
    shopCompareLoading.value = false;
  }
}

async function removeFavorite(shopId) {
  try {
    await userStore.toggleFavorite(shopId);
    favoriteShops.value = favoriteShops.value.filter((item) => Number(item.id) !== Number(shopId));
    ElMessage.success('已取消收藏');
  } catch (error) {
    ElMessage.error(error?.message || '取消收藏失败');
  }
}

async function refreshOrderStatus(order) {
  try {
    const status = await paymentApi.status(order.orderId);
    userStore.updateOrder(order.orderId, { status: Number(status) });
    ElMessage.success(`订单状态：${formatOrderStatus(status)}`);
  } catch (error) {
    ElMessage.error(error?.message || '刷新订单状态失败');
  }
}

async function simulateOrderPayment(order) {
  try {
    const result = await paymentApi.simulate(order.orderId);
    await userStore.refreshOrders();
    ElMessage.success(typeof result === 'string' ? result : '模拟支付成功');
  } catch (error) {
    ElMessage.error(error?.message || '模拟支付失败');
  }
}

async function cancelOrder(orderId) {
  try {
    await userStore.cancelOrder(orderId);
    ElMessage.success('订单已取消');
  } catch (error) {
    ElMessage.error(error?.message || '取消订单失败');
  }
}

async function refreshOrders() {
  try {
    await userStore.refreshOrders();
    ElMessage.success('订单已刷新');
  } catch (error) {
    ElMessage.error(error?.message || '刷新订单失败');
  }
}

function saveAddress() {
  if (!addressForm.detail.trim()) {
    ElMessage.warning('请先输入详细地址');
    return;
  }
  userStore.addAddress({ city: userStore.city, contact: addressForm.contact, phone: addressForm.phone, detail: addressForm.detail });
  addressForm.contact = '';
  addressForm.phone = '';
  addressForm.detail = '';
  ElMessage.success('地址已保存');
}

function clearAiHistory() {
  aiStore.clearHistory();
  ElMessage.success('AI 记录已清空');
}

async function clearFavorites() {
  try {
    await userStore.clearFavorites();
    favoriteShops.value = [];
    ElMessage.success('收藏已清空');
  } catch (error) {
    ElMessage.error(error?.message || '清空收藏失败');
  }
}

async function clearVisitHistory() {
  try {
    await shopVisitApi.clear();
    visitedShops.value = [];
    ElMessage.success('浏览足迹已清空');
  } catch (error) {
    ElMessage.error(error?.message || '清空足迹失败');
  }
}

async function publishBlog() {
  if (!blogForm.shopId || Number.isNaN(Number(blogForm.shopId))) {
    ElMessage.warning('请先填写有效的店铺ID');
    return;
  }
  if (!blogForm.title.trim() || !blogForm.content.trim()) {
    ElMessage.warning('请先填写标题和内容');
    return;
  }
  publishing.value = true;
  try {
    await blogApi.create({
      shopId: blogForm.shopId ? Number(blogForm.shopId) : null,
      title: blogForm.title,
      images: blogForm.images,
      content: blogForm.content
    });
    ElMessage.success('笔记发布成功');
    dialogs.publish = false;
    resetBlogForm();
    await loadProfile();
  } catch (error) {
    ElMessage.error(error?.message || '发布笔记失败');
  } finally {
    publishing.value = false;
  }
}

function triggerBlogImageUpload() {
  blogImageInput.value?.click();
}

function appendBlogImages(paths) {
  const currentImages = parseImageList(blogForm.images);
  const mergedImages = [...new Set([...currentImages, ...paths.filter(Boolean)])];
  blogForm.images = mergedImages.join(',');
}

async function uploadBlogImages(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) {
    return;
  }
  uploadingImages.value = true;
  try {
    const paths = await Promise.all(files.map((file) => uploadApi.uploadBlogImage(file)));
    appendBlogImages(paths);
    ElMessage.success(`已上传 ${paths.length} 张图片`);
  } catch (error) {
    ElMessage.error(error?.message || '图片上传失败');
  } finally {
    uploadingImages.value = false;
    event.target.value = '';
  }
}

function resetBlogForm() {
  blogForm.shopId = '';
  blogForm.title = '';
  blogForm.images = '';
  blogForm.content = '';
}

function viewBlog(blog) {
  activeBlog.value = normalizeBlog(blog);
  blogDetailVisible.value = true;
}

async function viewBlogById(blogId) {
  try {
    const blog = await blogApi.getDetail(blogId);
    viewBlog(blog);
  } catch (error) {
    ElMessage.error(error?.message || '加载笔记失败');
  }
}

function handleProfileBlogCommentCreated(comment) {
  if (comment?.id && !myComments.value.some((item) => Number(item.id) === Number(comment.id))) {
    myComments.value = [normalizeComment(comment), ...myComments.value];
  }
  if (!activeBlog.value) return;
  const nextComments = Number(activeBlog.value.comments || 0) + 1;
  activeBlog.value = {
    ...activeBlog.value,
    comments: nextComments
  };
  myBlogs.value = myBlogs.value.map((item) => (
    Number(item.id) === Number(activeBlog.value.id)
      ? { ...item, comments: nextComments }
      : item
  ));
  followFeed.value = followFeed.value.map((item) => (
    Number(item.id) === Number(activeBlog.value.id)
      ? { ...item, comments: nextComments }
      : item
  ));
}

function goShop(shopId) {
  dialogs.favorites = false;
  dialogs.visits = false;
  dialogs.orders = false;
  dialogs.reviews = false;
  dialogs.feed = false;
  dialogs.profileRecommend = false;
  dialogs.shopCompare = false;
  blogDetailVisible.value = false;
  router.push(`/shop/${shopId}`);
}

function formatOrderStatus(status) {
  switch (Number(status)) {
    case 1: return '待支付';
    case 2: return '已支付';
    case 3: return '已核销';
    case 4: return '已取消';
    case 5: return '退款中';
    case 6: return '已退款';
    default: return '未知状态';
  }
}

function formatTime(value) {
  if (!value) return '刚刚';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
</script>

<style scoped lang="scss">
.experience-notice {
  margin: 0 0 12px;
  padding: 10px 12px;
  color: #705b16;
  font-size: 13px;
  border-left: 3px solid #d9aa00;
  background: #fff9dc;
}
.empty-login,
.profile-top { padding: 28px; margin: 18px 0 16px; }
.empty-login { display: grid; justify-items: start; gap: 12px; }
.profile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background: linear-gradient(135deg, #ff7d1a 0%, #ff6700 100%);
  color: #fff;
}
.user-base { display: flex; align-items: center; gap: 16px; }
.user-base h1 { margin: 0 0 8px; }
.user-base p { margin: 0; opacity: 0.9; }
.profile-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 14px;
}
.stat-card {
  display: grid;
  gap: 8px;
  justify-items: center;
  padding: 22px 14px;
  border: none;
  background: #fff;
  cursor: pointer;
}
.stat-card strong { font-size: 28px; color: var(--dp-primary); }
.stat-card span { color: #666; }
.menu-panel,
.blog-panel { margin-top: 18px; padding: 18px; }
.menu-list { display: grid; }
.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 0;
  border: none;
  border-bottom: 1px solid #f0f0f0;
  background: transparent;
  cursor: pointer;
}
.my-blog-list,
.dialog-list { display: grid; gap: 12px; }
.my-blog-item,
.panel-item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  padding: 14px;
  border-radius: 12px;
  background: #fffaf7;
}
.my-blog-item p,
.panel-item p { margin: 0; color: #666; line-height: 1.7; }
.blog-meta { display: flex; flex-wrap: wrap; gap: 12px; color: #999; font-size: 13px; }
.blog-actions,
.panel-actions,
.setting-actions,
.publish-actions,
.detail-footer-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.address-form,
.publish-form { display: grid; gap: 12px; }
.upload-row {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #999;
  font-size: 13px;
}
.hidden-file-input { display: none; }
.preview-images { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); }
.preview-images img { height: 96px; }
.compact-top { margin-top: 16px; }
.support-box { display: grid; gap: 10px; color: #555; line-height: 1.7; }
.feed-actions { display: flex; justify-content: flex-end; gap: 10px; }
.compare-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  color: #888;
}
.compare-toolbar > div {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.ai-profile-box { display: grid; gap: 14px; }
.ai-profile-toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; color: #888; }
.ai-summary,
.ai-notice {
  margin: 0;
  line-height: 1.8;
}
.ai-summary { color: #444; }
.ai-notice { color: #a36b00; }
.dialog-header h3 { margin: 0 0 8px; font-size: 22px; }
.dialog-header p { margin: 0; color: #999; }
.detail-dialog-body { display: grid; gap: 18px; }
.detail-images {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.detail-images img {
  width: 100%;
  height: 160px;
  object-fit: cover;
  border-radius: 12px;
  background: #f5f5f5;
}
.detail-content {
  margin: 0;
  font-size: 15px;
  line-height: 1.9;
  color: #444;
  white-space: pre-wrap;
}
.empty-block { color: #999; }
@media (max-width: 767px) {
  .stats-grid { grid-template-columns: 1fr; }
  .profile-top,
  .my-blog-item,
  .panel-item { flex-direction: column; grid-template-columns: 1fr; align-items: flex-start; }
  .profile-actions { width: 100%; }
}
</style>
