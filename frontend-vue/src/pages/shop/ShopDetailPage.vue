<template>
  <div class="page-shell">
    <div class="page-container detail-page" v-if="detail">
      <div class="detail-top-bar">
        <el-button circle @click="router.back()">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <div class="right-actions">
          <el-button round @click="toggleFavorite">
            {{ userStore.isFavorite(detail.id) ? '已收藏' : '收藏' }}
          </el-button>
          <el-button type="primary" round @click="askAiForShop">{{ Number(detail.typeId) === 1 ? 'AI推荐菜品' : 'AI推荐项目' }}</el-button>
        </div>
      </div>

      <section class="hero card-panel">
        <el-carousel height="300px">
          <el-carousel-item v-for="image in carouselImages" :key="image">
            <img class="hero-image" :src="image" :alt="detail.name" />
          </el-carousel-item>
        </el-carousel>

        <div class="hero-info">
          <div>
            <div class="shop-title-row">
              <h1>{{ detail.name }}</h1>
              <span v-if="detail.isDemo" class="demo-label">演示门店</span>
            </div>
            <div class="score-row">
              <el-rate :model-value="detail.score" disabled allow-half />
              <span>{{ detail.score }}</span>
              <span>人均 ¥{{ detail.price }}</span>
              <span>{{ detailDistance }}</span>
              <span class="tag-chip">{{ detail.status }}</span>
            </div>
          </div>

          <p v-if="detail.dataNotice" class="data-notice">{{ detail.dataNotice }}地图按钮仅用于验证坐标和路线链路。</p>

          <div class="meta-list">
            <div><strong>地址：</strong>{{ detail.address }}</div>
            <div><strong>电话：</strong>{{ detail.phone }}</div>
            <div><strong>营业时间：</strong>{{ detail.openHours }}</div>
            <div><strong>推荐：</strong>{{ detail.recommendText }}</div>
          </div>

          <div class="action-row">
            <el-button @click="toggleFavorite">收藏</el-button>
            <el-button
              tag="a"
              :href="navigationUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              导航
            </el-button>
            <el-button type="primary" @click="askAiForShop">AI助手推荐</el-button>
          </div>
        </div>
      </section>

      <section class="content-grid">
        <article class="card-panel dishes-panel">
          <div class="section-title">
            <h2>{{ featuredSectionTitle }}</h2>
            <p>{{ dishTip }}</p>
          </div>
          <div class="dish-list">
            <div v-for="dish in detail.dishes" :key="dish.name" class="dish-item hover-lift">
              <img :src="dish.image" :alt="dish.name" />
              <div>
                <strong>{{ dish.name }}</strong>
                <p>{{ dish.desc }}</p>
                <span>¥{{ dish.price }}</span>
              </div>
            </div>
          </div>
        </article>

        <article class="card-panel offer-panel">
          <div class="section-title">
            <h2>优惠活动</h2>
            <p>可领取优惠与限时活动，支付功能为本地体验流程</p>
          </div>
          <div class="offer-list">
            <div v-for="voucher in vouchers" :key="voucher.id" class="offer-item hover-lift" :class="{ disabled: !canPurchaseVoucher(voucher) }">
              <div class="offer-main">
                <div class="offer-head">
                  <strong>{{ voucher.title }}</strong>
                  <div class="offer-badges">
                    <span class="voucher-badge" :class="isSeckillVoucher(voucher) ? 'is-seckill' : 'is-normal'">
                      {{ isSeckillVoucher(voucher) ? '秒杀券' : '普通券' }}
                    </span>
                    <span class="voucher-badge is-light" :class="voucherStatusClass(voucher)">
                      {{ getVoucherStatusText(voucher) }}
                    </span>
                  </div>
                </div>
                <span>支付 ¥{{ formatMoney(voucher.payValue) }} / 抵扣 ¥{{ formatMoney(voucher.actualValue) }}</span>
                <span>{{ formatVoucherMeta(voucher) }}</span>
              </div>
              <div class="offer-actions">
                <el-button
                  size="small"
                  type="primary"
                  :loading="ordering && activeVoucherId === voucher.id"
                  :disabled="ordering || !canPurchaseVoucher(voucher)"
                  @click="submitVoucherOrder(voucher)"
                >
                  {{ getVoucherActionText(voucher) }}
                </el-button>
              </div>
            </div>
            <div v-if="!vouchers.length" class="empty-block">暂无可领取优惠券</div>
          </div>

          <div v-if="latestOrderId" class="payment-box">
            <strong>当前订单：{{ latestOrderId }}</strong>
            <span class="order-status-text">{{ orderReady ? '订单已落库，可继续支付' : '订单创建中，请稍候后再支付' }}</span>
            <div class="payment-actions">
              <el-button size="small" :loading="checkingOrder" @click="checkPaymentStatus">查状态</el-button>
              <el-button size="small" :disabled="!orderReady" :loading="paying" @click="simulatePayment">体验支付</el-button>
              <el-button size="small" :disabled="!orderReady" :loading="paying" @click="openPayUrl('alipay')">支付宝</el-button>
              <el-button size="small" :disabled="!orderReady" :loading="paying" @click="openPayUrl('wechat')">微信</el-button>
            </div>
          </div>
        </article>
      </section>

      <section class="card-panel comments-panel">
        <div class="section-title section-title-inline">
          <div>
            <h2>用户评论</h2>
            <p>{{ commentTip }}</p>
          </div>
          <el-button type="primary" @click="openPublishDialog">发布笔记</el-button>
        </div>
        <CommentItem
          v-for="comment in detail.comments"
          :key="comment.id"
          :comment="comment"
          @detail="openBlogDetail"
          @like="toggleCommentLike"
          @follow="toggleCommentFollow"
        />
        <div v-if="!detail.comments.length" class="empty-block">暂无用户探店笔记</div>
      </section>

      <el-dialog v-model="blogDetailVisible" width="680px" class="blog-detail-dialog" destroy-on-close>
        <template #header>
          <div class="blog-dialog-header" v-if="activeBlog">
            <div>
              <h2>{{ activeBlog.title || detail.name }}</h2>
              <p>{{ activeBlog.name || '匿名用户' }} · {{ activeBlog.liked || 0 }} 人点赞</p>
            </div>
            <el-button
              v-if="canFollowActiveBlog"
              size="small"
              :type="activeBlogFollowed ? 'success' : 'primary'"
              plain
              @click="toggleActiveBlogFollow"
            >
              {{ activeBlogFollowed ? '已关注' : '关注作者' }}
            </el-button>
          </div>
        </template>
        <div v-if="activeBlog" class="blog-dialog-body">
          <div v-if="activeBlog.imageList?.length" class="blog-dialog-images">
            <img
              v-for="(image, index) in activeBlog.imageList"
              :key="`${image}-${index}`"
              :src="image"
              alt="笔记图片"
              @error="useFallbackCommentImage($event, index)"
            />
          </div>
          <p>{{ activeBlog.content || '这位用户没有留下更多文字评价。' }}</p>
          <div class="liked-users">
            <strong>最近点赞</strong>
            <div v-if="likedUsers.length" class="liked-user-list">
              <span v-for="user in likedUsers" :key="user.id" class="liked-user">
                <el-avatar :src="resolveImage(user.icon, defaultAvatar)" :size="24" />
                {{ user.nickName || user.nickname || '用户' }}
              </span>
            </div>
            <span v-else class="empty-inline">暂时还没有点赞用户</span>
          </div>
          <CommonFollowPanel :user-id="activeBlog.userId" />
          <BlogCommentsPanel
            v-if="activeBlog?.id"
            :blog-id="activeBlog.id"
            :initial-count="Number(activeBlog.comments || 0)"
            @created="handleActiveBlogCommentCreated"
          />
          <div class="blog-dialog-actions">
            <el-button
              :type="activeBlog.isLike ? 'success' : 'primary'"
              :loading="socialLoading"
              @click="toggleActiveBlogLike"
            >
              {{ activeBlog.isLike ? '取消点赞' : '点赞' }} {{ activeBlog.liked || 0 }}
            </el-button>
          </div>
        </div>
      </el-dialog>

      <el-dialog v-model="publishDialogVisible" title="发布探店笔记" width="620px" destroy-on-close>
        <el-form class="publish-form" label-position="top">
          <el-form-item label="标题">
            <el-input v-model="blogForm.title" maxlength="80" show-word-limit placeholder="给这篇探店笔记起个标题" />
          </el-form-item>
          <el-form-item label="图片">
            <div class="publish-image-field">
              <div class="upload-row">
                <el-button size="small" :loading="uploadingPublishImages" @click="triggerPublishImageUpload">上传图片</el-button>
                <span>也可以手动粘贴图片地址</span>
                <input ref="publishImageInput" class="hidden-file-input" type="file" accept="image/*" multiple @change="uploadPublishImages" />
              </div>
              <el-input v-model="blogForm.images" placeholder="多个图片地址用英文逗号分隔，可先留空" />
              <div v-if="publishImagePreview.length" class="blog-dialog-images publish-preview-images">
                <img v-for="image in publishImagePreview" :key="image" :src="image" alt="笔记图片预览" />
              </div>
            </div>
          </el-form-item>
          <el-form-item label="内容">
            <el-input
              v-model="blogForm.content"
              type="textarea"
              :rows="6"
              maxlength="1200"
              show-word-limit
              placeholder="写下你的真实体验"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <div class="publish-actions">
            <el-button @click="publishDialogVisible = false">取消</el-button>
            <el-button type="primary" :loading="publishing" @click="publishBlog">发布</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { ArrowLeft } from '@element-plus/icons-vue';
import CommentItem from '@/components/common/CommentItem.vue';
import BlogCommentsPanel from '@/components/blog/BlogCommentsPanel.vue';
import CommonFollowPanel from '@/components/follow/CommonFollowPanel.vue';
import { shopApi } from '@/api/modules/shop';
import { voucherApi } from '@/api/modules/voucher';
import { paymentApi } from '@/api/modules/payment';
import { blogApi } from '@/api/modules/blog';
import { followApi } from '@/api/modules/follow';
import { aiApi } from '@/api/modules/ai';
import { uploadApi } from '@/api/modules/upload';
import { shopVisitApi } from '@/api/modules/shop-visit';
import { useAiStore } from '@/store/ai';
import { useUserStore } from '@/store/user';
import { calculateDistanceMeters, formatDistanceMeters, wgs84ToGcj02 } from '@/utils/coordinate';
import { DEFAULT_AVATAR, resolveImage, resolveImageList } from '@/utils/image';
import commentHotpot1 from '@/assets/images/comment-hotpot-1.svg';
import commentHotpot2 from '@/assets/images/comment-hotpot-2.svg';
import commentHotpot3 from '@/assets/images/comment-hotpot-3.svg';
import commentDessert1 from '@/assets/images/comment-dessert-1.svg';

const route = useRoute();
const router = useRouter();
const aiStore = useAiStore();
const userStore = useUserStore();
const detail = ref(null);
const vouchers = ref([]);
const latestOrderId = ref(null);
const latestOrderMeta = ref(null);
const usedRealComments = ref(false);
const usedAiInsight = ref(false);
const orderReady = ref(false);
const ordering = ref(false);
const paying = ref(false);
const checkingOrder = ref(false);
const activeVoucherId = ref(null);
const blogDetailVisible = ref(false);
const publishDialogVisible = ref(false);
const activeBlog = ref(null);
const likedUsers = ref([]);
const activeBlogFollowed = ref(false);
const socialLoading = ref(false);
const publishing = ref(false);
const uploadingPublishImages = ref(false);
const publishImageInput = ref(null);
const defaultAvatar = DEFAULT_AVATAR;
const fallbackCommentImages = [commentHotpot1, commentHotpot2, commentHotpot3, commentDessert1];
const blogForm = reactive({
  title: '',
  images: '',
  content: ''
});

const carouselImages = computed(() => {
  if (!detail.value) return [];
  return [detail.value.cover, ...detail.value.comments.flatMap((comment) => comment.images || [])]
    .filter(Boolean)
    .slice(0, 3);
});

const featuredSectionTitle = computed(() => (Number(detail.value?.typeId) === 1 ? '推荐菜品' : '热门项目'));
const detailDistance = computed(() => {
  const shop = detail.value;
  const location = userStore.effectiveLocation;
  if (!shop || !location) {
    return shop?.distance || '距离未知';
  }
  const origin = shop.coordinateSystem === 'gcj02'
    ? wgs84ToGcj02(location.x, location.y)
    : { x: Number(location.x), y: Number(location.y) };
  if (!origin) {
    return shop.distance || '距离未知';
  }
  const meters = calculateDistanceMeters(origin.x, origin.y, shop.x, shop.y);
  return meters == null ? (shop.distance || '距离未知') : formatDistanceMeters(meters);
});
const navigationUrl = computed(() => {
  const shop = detail.value;
  if (!shop) {
    return '';
  }
  const shopX = Number(shop.x);
  const shopY = Number(shop.y);
  return Number.isFinite(shopX) && Number.isFinite(shopY)
    ? buildAmapNavigationUrl(shop, shopX, shopY)
    : buildAmapSearchUrl(shop);
});
const dishTip = computed(() => {
  if (usedAiInsight.value) {
    return '根据当前公开评价整理，实际供应和价格请以门店为准';
  }
  if (detail.value?.featuredItemsSource === 'sample') {
    return '以下为同类门店常见项目，仅供体验参考，实际供应和价格请以门店为准';
  }
  return '门店推荐项目，实际供应请以到店信息为准';
});
const commentTip = computed(() => (usedRealComments.value ? '来自用户公开发布的探店笔记' : '这家门店暂时还没有公开探店笔记'));
const canFollowActiveBlog = computed(() => canFollowUser(activeBlog.value?.userId));
const publishImagePreview = computed(() => parsePublishImages(blogForm.images).slice(0, 6));

onMounted(loadDetail);

async function loadDetail() {
  try {
    const shopId = route.params.id;
    const shopDetail = await shopApi.getDetail(shopId);
    detail.value = mergeDetail(shopDetail, null, []);
    aiStore.setCurrentShop(detail.value);

    const [voucherList, shopBlogs] = await Promise.all([
      voucherApi.listByShop(shopId).catch(() => []),
      loadShopBlogs(shopId)
    ]);

    if (String(route.params.id) !== String(shopId)) {
      return;
    }

    detail.value = mergeDetail(shopDetail, null, shopBlogs);
    await refreshCommentFollowStates();
    vouchers.value = voucherList;
    aiStore.setCurrentShop(detail.value);
    loadAiInsight(shopId, shopDetail, shopBlogs);
    if (userStore.isLoggedIn) {
      await Promise.all([
        userStore.refreshOrders().catch(() => {}),
        shopVisitApi.record(detail.value.id).catch(() => {})
      ]);
    }
    const latestOrder = findLatestOrder(detail.value.id);
    latestOrderId.value = latestOrder?.orderId || null;
    latestOrderMeta.value = latestOrder || null;
    if (latestOrderId.value) {
      const shouldWaitAsync = isAsyncPendingOrder(latestOrderMeta.value);
      orderReady.value = !shouldWaitAsync;
      if (shouldWaitAsync) {
        await ensureOrderReady(latestOrderId.value, false);
      }
    }
  } catch (error) {
    ElMessage.error(error?.message || '加载商家详情失败');
  }
}

async function loadAiInsight(shopId, shopDetail, shopBlogs) {
  const insight = await aiApi.analyzeShop(shopId).catch(() => null);
  if (!insight || String(route.params.id) !== String(shopId) || !detail.value) {
    return;
  }
  detail.value = mergeDetail(shopDetail, insight, shopBlogs);
  await refreshCommentFollowStates();
  aiStore.setCurrentShop(detail.value);
}

async function loadShopBlogs(shopId) {
  const results = await blogApi.getByShop(shopId, 1).catch(() => []);
  const uniqueMap = new Map();
  results.forEach((item) => uniqueMap.set(item.id, item));
  return [...uniqueMap.values()].slice(0, 3);
}

function mergeDetail(baseDetail, insight, shopBlogs) {
  const nextDetail = {
    ...baseDetail,
    dishes: baseDetail.dishes,
    comments: baseDetail.comments,
    recommendText: baseDetail.recommendText
  };

  if (Array.isArray(shopBlogs) && shopBlogs.length) {
    nextDetail.comments = shopBlogs.map((blog) => ({
      id: blog.id,
      blogId: blog.id,
      userId: blog.userId,
      shopId: blog.shopId,
      title: blog.title,
      user: blog.name || '匿名用户',
      avatar: resolveImage(blog.icon, defaultAvatar),
      score: calculateBlogScore(blog),
      content: blog.content || blog.title || '这位用户没有留下更多文字评价。',
      images: parseImages(blog.images),
      liked: Number(blog.liked || 0),
      comments: Number(blog.comments || 0),
      isLike: Boolean(blog.isLike),
      canFollow: canFollowUser(blog.userId),
      isFollow: false,
      rawBlog: blog
    }));
    usedRealComments.value = true;
  } else {
    usedRealComments.value = false;
  }

  if (insight?.signatureDishes?.length) {
    nextDetail.dishes = insight.signatureDishes.map((name, index) => ({
      name,
      price: baseDetail.price,
      desc: index === 0 ? insight.summary || 'AI 认为这是当前门店最值得尝试的菜品。' : `AI 推荐指数 Top ${index + 1}`,
      image: baseDetail.cover
    }));
    nextDetail.recommendText = insight.summary || baseDetail.recommendText;
    usedAiInsight.value = true;
  } else {
    usedAiInsight.value = false;
  }

  return nextDetail;
}

function parseImages(images) {
  return resolveImageList(images, fallbackCommentImages, 3);
}

function calculateBlogScore(blog) {
  const liked = Number(blog?.liked || 0);
  if (liked >= 100) return 5;
  if (liked >= 50) return 4.8;
  if (liked >= 20) return 4.6;
  if (liked >= 5) return 4.3;
  return 4;
}

function canFollowUser(userId) {
  const currentUserId = userStore.profile?.id;
  return Boolean(userId && (!currentUserId || Number(userId) !== Number(currentUserId)));
}

async function refreshCommentFollowStates() {
  if (!detail.value?.comments?.length) return;
  const comments = await Promise.all(detail.value.comments.map(async (comment) => {
    const canFollow = canFollowUser(comment.userId);
    if (!userStore.isLoggedIn || !canFollow) {
      return {
        ...comment,
        canFollow,
        isFollow: false
      };
    }
    const isFollow = await followApi.isFollow(comment.userId).catch(() => false);
    return {
      ...comment,
      canFollow,
      isFollow: Boolean(isFollow)
    };
  }));
  detail.value = {
    ...detail.value,
    comments
  };
}

function patchCommentsByBlogId(blogId, patch) {
  if (!detail.value?.comments?.length) return;
  detail.value = {
    ...detail.value,
    comments: detail.value.comments.map((comment) => (
      Number(comment.blogId) === Number(blogId)
        ? { ...comment, ...patch }
        : comment
    ))
  };
}

function patchCommentsByUserId(userId, patch) {
  if (!detail.value?.comments?.length) return;
  detail.value = {
    ...detail.value,
    comments: detail.value.comments.map((comment) => (
      Number(comment.userId) === Number(userId)
        ? { ...comment, ...patch }
        : comment
    ))
  };
}

function normalizeBlogDetail(blog, seed = {}) {
  const imageSource = blog?.images ?? (Array.isArray(seed.images) ? seed.images.join(',') : seed.images);
  const blogId = blog?.id ?? seed.blogId ?? seed.id;
  return {
    ...seed,
    ...blog,
    id: blogId,
    blogId,
    userId: blog?.userId ?? seed.userId,
    shopId: blog?.shopId ?? seed.shopId ?? detail.value?.id,
    title: blog?.title ?? seed.title,
    name: blog?.name ?? seed.user,
    icon: resolveImage(blog?.icon ?? seed.avatar, defaultAvatar),
    content: blog?.content ?? seed.content,
    liked: Number(blog?.liked ?? seed.liked ?? 0),
    comments: Number(blog?.comments ?? seed.comments ?? 0),
    isLike: Boolean(blog?.isLike ?? seed.isLike),
    imageList: parseImages(imageSource)
  };
}

async function openBlogDetail(comment) {
  if (!comment.blogId) return;
  try {
    const blog = await blogApi.getDetail(comment.blogId);
    activeBlog.value = normalizeBlogDetail(blog, comment);
    likedUsers.value = await blogApi.getLikes(activeBlog.value.id).catch(() => []);
    activeBlogFollowed.value = userStore.isLoggedIn && canFollowUser(activeBlog.value.userId)
      ? Boolean(await followApi.isFollow(activeBlog.value.userId).catch(() => false))
      : false;
    patchCommentsByBlogId(activeBlog.value.id, {
      liked: activeBlog.value.liked,
      isLike: activeBlog.value.isLike,
      isFollow: activeBlogFollowed.value
    });
    blogDetailVisible.value = true;
  } catch (error) {
    ElMessage.error(error?.message || '加载笔记详情失败');
  }
}

async function toggleCommentLike(comment) {
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  if (!comment.blogId) return;
  socialLoading.value = true;
  const nextIsLike = !comment.isLike;
  const nextLiked = Math.max(0, Number(comment.liked || 0) + (nextIsLike ? 1 : -1));
  try {
    await blogApi.toggleLike(comment.blogId);
    patchCommentsByBlogId(comment.blogId, {
      isLike: nextIsLike,
      liked: nextLiked
    });
    if (activeBlog.value && Number(activeBlog.value.id) === Number(comment.blogId)) {
      activeBlog.value = {
        ...activeBlog.value,
        isLike: nextIsLike,
        liked: nextLiked
      };
      likedUsers.value = await blogApi.getLikes(comment.blogId).catch(() => likedUsers.value);
    }
    ElMessage.success(nextIsLike ? '点赞成功' : '已取消点赞');
  } catch (error) {
    ElMessage.error(error?.message || '点赞操作失败');
  } finally {
    socialLoading.value = false;
  }
}

async function toggleActiveBlogLike() {
  if (!activeBlog.value) return;
  await toggleCommentLike({
    blogId: activeBlog.value.id,
    liked: activeBlog.value.liked,
    isLike: activeBlog.value.isLike
  });
}

async function toggleCommentFollow(comment) {
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  if (!comment.userId || !canFollowUser(comment.userId)) return;
  socialLoading.value = true;
  const nextIsFollow = !comment.isFollow;
  try {
    await followApi.follow(comment.userId, nextIsFollow);
    patchCommentsByUserId(comment.userId, { isFollow: nextIsFollow });
    if (activeBlog.value && Number(activeBlog.value.userId) === Number(comment.userId)) {
      activeBlogFollowed.value = nextIsFollow;
    }
    ElMessage.success(nextIsFollow ? '关注成功' : '已取消关注');
  } catch (error) {
    ElMessage.error(error?.message || '关注操作失败');
  } finally {
    socialLoading.value = false;
  }
}

async function toggleActiveBlogFollow() {
  if (!activeBlog.value) return;
  await toggleCommentFollow({
    userId: activeBlog.value.userId,
    isFollow: activeBlogFollowed.value
  });
}

function handleActiveBlogCommentCreated() {
  if (!activeBlog.value) return;
  const nextComments = Number(activeBlog.value.comments || 0) + 1;
  activeBlog.value = {
    ...activeBlog.value,
    comments: nextComments
  };
  patchCommentsByBlogId(activeBlog.value.id, { comments: nextComments });
}

function openPublishDialog() {
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  blogForm.title = `${detail.value.name} 探店体验`;
  blogForm.images = '';
  blogForm.content = '';
  publishDialogVisible.value = true;
}

function parsePublishImages(images) {
  return String(images || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function triggerPublishImageUpload() {
  publishImageInput.value?.click();
}

function appendPublishImages(paths) {
  const currentImages = parsePublishImages(blogForm.images);
  const mergedImages = [...new Set([...currentImages, ...paths.filter(Boolean)])];
  blogForm.images = mergedImages.join(',');
}

async function uploadPublishImages(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) {
    return;
  }
  uploadingPublishImages.value = true;
  try {
    const paths = await Promise.all(files.map((file) => uploadApi.uploadBlogImage(file)));
    appendPublishImages(paths);
    ElMessage.success(`已上传 ${paths.length} 张图片`);
  } catch (error) {
    ElMessage.error(error?.message || '图片上传失败');
  } finally {
    uploadingPublishImages.value = false;
    event.target.value = '';
  }
}

async function publishBlog() {
  if (!blogForm.title.trim()) {
    ElMessage.warning('请填写笔记标题');
    return;
  }
  if (!blogForm.content.trim()) {
    ElMessage.warning('请填写笔记内容');
    return;
  }
  publishing.value = true;
  try {
    await blogApi.create({
      shopId: Number(detail.value.id),
      title: blogForm.title.trim(),
      images: blogForm.images.trim(),
      content: blogForm.content.trim()
    });
    ElMessage.success('笔记发布成功');
    publishDialogVisible.value = false;
    await loadDetail();
  } catch (error) {
    ElMessage.error(error?.message || '发布笔记失败');
  } finally {
    publishing.value = false;
  }
}

function useFallbackCommentImage(event, index) {
  const target = event.currentTarget;
  if (target.dataset.fallbackApplied) {
    return;
  }
  target.dataset.fallbackApplied = 'true';
  target.src = fallbackCommentImages[index % fallbackCommentImages.length];
}

function findLatestOrder(shopId) {
  const orders = userStore.orderHistory.filter((item) => Number(item.shopId) === Number(shopId));
  return orders[0] || null;
}

async function toggleFavorite() {
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  try {
    const isFavorite = await userStore.toggleFavorite(detail.value.id);
    ElMessage.success(isFavorite ? '已加入收藏' : '已取消收藏');
  } catch (error) {
    ElMessage.error(error?.message || '收藏操作失败');
  }
}

function buildAmapNavigationUrl(shop, shopX, shopY) {
  const userLocation = userStore.effectiveLocation;
  const userX = Number(userLocation?.x);
  const userY = Number(userLocation?.y);
  const coordinateSystem = shop.coordinateSystem === 'wgs84' ? 'wgs84' : 'gaode';
  const params = [];
  if (Number.isFinite(userX) && Number.isFinite(userY)) {
    const origin = wgs84ToGcj02(userX, userY);
    params.push(`from%5Blnglat%5D=${origin.x},${origin.y}`);
    params.push(`from%5Bname%5D=${encodeMapParam(userLocation.label || '我的位置')}`);
  }
  const destination = coordinateSystem === 'wgs84'
    ? wgs84ToGcj02(shopX, shopY)
    : { x: shopX, y: shopY };
  params.push(`to%5Blnglat%5D=${destination.x},${destination.y}`);
  params.push(`to%5Bname%5D=${encodeMapParam(shop.name)}`);
  params.unshift('policy=2');
  params.unshift('type=car');
  params.push('src=cityaihub');
  params.push('callnative=1');
  params.push('innersrc=uriapi');
  return `https://ditu.amap.com/dir?${params.join('&')}`;
}

function buildAmapSearchUrl(shop) {
  return `https://ditu.amap.com/search?query=${encodeMapParam(`${shop.name} ${shop.address}`)}&src=cityaihub`;
}

function encodeMapParam(value) {
  return encodeURIComponent(value || '');
}

async function askAiForShop() {
  aiStore.setCurrentShop(detail.value);
  aiStore.openDrawer();
  await aiStore.sendShopInsight(detail.value);
}

function isSeckillVoucher(voucher) {
  return Number(voucher?.type) === 1;
}

function toTime(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

function getVoucherStatus(voucher) {
  if (voucher?.status != null && Number(voucher.status) !== 1) {
    return 'offline';
  }
  if (isSeckillVoucher(voucher)) {
    const now = Date.now();
    const beginTime = toTime(voucher.beginTime);
    const endTime = toTime(voucher.endTime);
    if (beginTime && now < beginTime) {
      return 'upcoming';
    }
    if (endTime && now > endTime) {
      return 'expired';
    }
    if (Number(voucher.stock ?? 0) <= 0) {
      return 'soldout';
    }
  }
  return 'available';
}

function getVoucherStatusText(voucher) {
  switch (getVoucherStatus(voucher)) {
    case 'offline': return '已下架';
    case 'upcoming': return '未开始';
    case 'expired': return '已结束';
    case 'soldout': return '已抢光';
    default: return '可购买';
  }
}

function voucherStatusClass(voucher) {
  return `is-${getVoucherStatus(voucher)}`;
}

function canPurchaseVoucher(voucher) {
  return getVoucherStatus(voucher) === 'available';
}

function getVoucherActionText(voucher) {
  if (!canPurchaseVoucher(voucher)) {
    return getVoucherStatusText(voucher);
  }
  return isSeckillVoucher(voucher) ? '抢券' : '立即购买';
}

function formatVoucherMeta(voucher) {
  if (isSeckillVoucher(voucher)) {
    return `秒杀券 ｜ 库存 ${voucher.stock ?? '不限'} ｜ ${voucher.beginTime || '即时生效'}`;
  }
  return '普通券 ｜ 即时购买 ｜ 下单后可直接支付';
}

function isAsyncPendingOrder(order) {
  if (!order) return false;
  const asyncCreated = order.asyncCreated === true;
  const seckillType = Number(order.voucherType) === 1;
  return (asyncCreated || seckillType) && Number(order.status ?? 1) === 1;
}

async function submitVoucherOrder(voucher) {
  if (!canPurchaseVoucher(voucher)) {
    ElMessage.warning(`${getVoucherStatusText(voucher)}，暂不可下单`);
    return;
  }
  activeVoucherId.value = voucher.id;
  try {
    if (isSeckillVoucher(voucher)) {
      await seckillVoucher(voucher);
      return;
    }
    await buyVoucher(voucher);
  } finally {
    activeVoucherId.value = null;
  }
}

async function buyVoucher(voucher) {
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  ordering.value = true;
  try {
    latestOrderId.value = String(await voucherApi.buy(voucher.id));
    latestOrderMeta.value = {
      orderId: latestOrderId.value,
      shopId: detail.value.id,
      voucherId: voucher.id,
      voucherType: voucher.type,
      asyncCreated: false,
      status: 1
    };
    orderReady.value = true;
    userStore.recordOrder({
      orderId: latestOrderId.value,
      shopId: detail.value.id,
      shopName: detail.value.name,
      voucherId: voucher.id,
      voucherTitle: voucher.title,
      voucherType: voucher.type,
      asyncCreated: false,
      payAmount: formatMoney(voucher.payValue),
      actualAmount: formatMoney(voucher.actualValue),
      status: 1
    });
    ElMessage.success(`普通券下单成功，订单ID：${latestOrderId.value}，可以直接支付`);
  } catch (error) {
    ElMessage.error(error?.message || '普通券购买失败');
  } finally {
    ordering.value = false;
  }
}

async function seckillVoucher(voucher) {
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  ordering.value = true;
  try {
    latestOrderId.value = String(await voucherApi.seckill(voucher.id));
    latestOrderMeta.value = {
      orderId: latestOrderId.value,
      shopId: detail.value.id,
      voucherId: voucher.id,
      voucherType: voucher.type,
      asyncCreated: true,
      status: 1
    };
    orderReady.value = false;
    userStore.recordOrder({
      orderId: latestOrderId.value,
      shopId: detail.value.id,
      shopName: detail.value.name,
      voucherId: voucher.id,
      voucherTitle: voucher.title,
      voucherType: voucher.type,
      asyncCreated: true,
      payAmount: formatMoney(voucher.payValue),
      actualAmount: formatMoney(voucher.actualValue),
      status: 1
    });
    ElMessage.success(`抢券成功，订单ID：${latestOrderId.value}，正在等待订单落库`);
    await ensureOrderReady(latestOrderId.value, true);
  } catch (error) {
    ElMessage.error(error?.message || '抢券失败');
  } finally {
    ordering.value = false;
  }
}

async function ensureOrderReady(orderId, notifyWhenReady = false) {
  checkingOrder.value = true;
  try {
    const targetOrderId = String(orderId);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      try {
        const status = await paymentApi.status(targetOrderId);
        if (Number(status) === 0) {
          await wait(800);
          continue;
        }
        orderReady.value = true;
        userStore.updateOrder(targetOrderId, { status: Number(status) });
        if (latestOrderMeta.value && String(latestOrderMeta.value.orderId) === targetOrderId) {
          latestOrderMeta.value = {
            ...latestOrderMeta.value,
            status: Number(status)
          };
        }
        if (notifyWhenReady) {
          ElMessage.success('订单已创建完成，可以继续支付');
        }
        return true;
      } catch (error) {
        if (!String(error?.message || '').includes('订单不存在') && !String(error?.message || '').includes('订单创建中')) {
          throw error;
        }
        await wait(800);
      }
    }
    ElMessage.warning('订单正在排队创建，请稍后再点击支付');
    return false;
  } finally {
    checkingOrder.value = false;
  }
}

async function checkPaymentStatus() {
  if (!latestOrderId.value) return;
  try {
    const ready = isAsyncPendingOrder(latestOrderMeta.value)
      ? await ensureOrderReady(latestOrderId.value, false)
      : true;
    if (!ready) return;
    const status = await paymentApi.status(latestOrderId.value);
    userStore.updateOrder(latestOrderId.value, { status: Number(status) });
    if (latestOrderMeta.value) {
      latestOrderMeta.value = {
        ...latestOrderMeta.value,
        status: Number(status)
      };
    }
    ElMessage.success(`当前订单状态：${formatOrderStatus(status)}`);
  } catch (error) {
    ElMessage.error(error?.message || '查询状态失败');
  }
}

async function simulatePayment() {
  if (!latestOrderId.value) return;
  paying.value = true;
  try {
    const ready = isAsyncPendingOrder(latestOrderMeta.value)
      ? await ensureOrderReady(latestOrderId.value, false)
      : true;
    if (!ready) return;
    const result = await paymentApi.simulate(latestOrderId.value);
    userStore.updateOrder(latestOrderId.value, { status: 2, payType: 1 });
    orderReady.value = true;
    if (latestOrderMeta.value) {
      latestOrderMeta.value = {
        ...latestOrderMeta.value,
        status: 2,
        payType: 1
      };
    }
    ElMessage.success(typeof result === 'string' ? result : '模拟支付成功');
  } catch (error) {
    ElMessage.error(error?.message || '模拟支付失败');
  } finally {
    paying.value = false;
  }
}

async function openPayUrl(type) {
  if (!latestOrderId.value) return;
  paying.value = true;
  try {
    const ready = isAsyncPendingOrder(latestOrderMeta.value)
      ? await ensureOrderReady(latestOrderId.value, false)
      : true;
    if (!ready) return;
    const result = type === 'alipay'
      ? await paymentApi.alipay(latestOrderId.value)
      : await paymentApi.wechat(latestOrderId.value);
    userStore.updateOrder(latestOrderId.value, { payType: type === 'alipay' ? 2 : 3 });
    if (latestOrderMeta.value) {
      latestOrderMeta.value = {
        ...latestOrderMeta.value,
        payType: type === 'alipay' ? 2 : 3
      };
    }
    ElMessage.success(result?.payUrl ? `支付链接：${result.payUrl}` : '支付链接已生成');
  } catch (error) {
    ElMessage.error(error?.message || '创建支付单失败');
  } finally {
    paying.value = false;
  }
}

function formatMoney(value) {
  const amount = Number(value || 0);
  return (amount / 100).toFixed(2);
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

function wait(duration) {
  return new Promise((resolve) => setTimeout(resolve, duration));
}
</script>

<style scoped lang="scss">
.detail-page { padding-top: 18px; }
.detail-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.right-actions { display: flex; gap: 10px; }
.hero {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 18px;
  padding: 18px;
}
.shop-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.shop-title-row h1 { margin: 0; }
.demo-label {
  padding: 4px 8px;
  color: #735800;
  font-size: 12px;
  border-radius: 4px;
  background: #fff0ad;
}
.data-notice {
  margin: 0;
  padding: 10px 12px;
  color: #705b16;
  font-size: 13px;
  line-height: 1.6;
  border-left: 3px solid #d9aa00;
  background: #fff9dc;
}
.hero-image {
  width: 100%;
  height: 300px;
  object-fit: cover;
  border-radius: 14px;
  background: #fff4eb;
}
.hero-info {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
}
.hero-info h1 { margin: 0; font-size: 30px; }
.score-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
  color: #666;
}
.meta-list {
  display: grid;
  gap: 12px;
  line-height: 1.8;
  color: #555;
}
.action-row { display: flex; flex-wrap: wrap; gap: 10px; }
.content-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 16px;
  margin-top: 18px;
}
.dishes-panel,
.offer-panel,
.comments-panel { padding: 18px; }
.dish-list { display: grid; gap: 14px; }
.dish-item {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 14px;
  padding: 12px;
  border-radius: 12px;
  background: #fffaf7;
}
.dish-item img {
  width: 100%;
  height: 88px;
  object-fit: cover;
  border-radius: 10px;
}
.dish-item p { margin: 8px 0; color: #666; }
.dish-item span { color: var(--dp-primary); font-weight: 700; }
.offer-list { display: grid; gap: 12px; }
.offer-item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  padding: 14px;
  border-radius: 12px;
  color: #8a4a14;
  background: #fff5ec;
}
.offer-main { display: grid; gap: 6px; }
.offer-main span { font-size: 13px; color: #8a4a14; }
.offer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.offer-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.voucher-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.voucher-badge.is-seckill {
  color: #fff;
  background: linear-gradient(135deg, #ff6700, #ff8a3d);
}
.voucher-badge.is-normal {
  color: #ff6700;
  background: #fff1e7;
}
.voucher-badge.is-light {
  color: #8a4a14;
  background: #fde6d5;
}
.voucher-badge.is-available {
  color: #1f8f55;
  background: #e9f8ef;
}
.voucher-badge.is-upcoming {
  color: #9a6b00;
  background: #fff4d9;
}
.voucher-badge.is-expired,
.voucher-badge.is-offline,
.voucher-badge.is-soldout {
  color: #999;
  background: #f1f1f1;
}
.offer-item.disabled {
  opacity: 0.82;
  background: #faf7f4;
}
.offer-actions,
.payment-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.payment-box {
  display: grid;
  gap: 12px;
  margin-top: 14px;
  padding: 14px;
  border-radius: 12px;
  background: #f8f8f8;
}
.order-status-text { color: #999; font-size: 13px; }
.empty-block { color: #999; }
.comments-panel { margin-top: 18px; }
.section-title-inline {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}
.blog-dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.blog-dialog-header h2 {
  margin: 0;
  font-size: 20px;
}
.blog-dialog-header p {
  margin: 6px 0 0;
  color: #888;
}
.blog-dialog-body {
  display: grid;
  gap: 16px;
}
.blog-dialog-body p {
  margin: 0;
  line-height: 1.8;
  color: #444;
}
.blog-dialog-images {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.blog-dialog-images img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 12px;
  background: #fff4eb;
}
.liked-users {
  display: grid;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background: #fafafa;
}
.liked-user-list,
.blog-dialog-actions,
.publish-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.liked-user {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #666;
}
.empty-inline {
  color: #999;
  font-size: 13px;
}
.publish-form {
  display: grid;
  gap: 4px;
}
.publish-image-field {
  display: grid;
  width: 100%;
  gap: 10px;
}
.upload-row {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #999;
  font-size: 13px;
}
.hidden-file-input { display: none; }
.publish-preview-images {
  grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
}
@media (max-width: 767px) {
  .detail-top-bar,
  .hero,
  .content-grid,
  .offer-item { grid-template-columns: 1fr; flex-direction: column; }
  .detail-top-bar { align-items: flex-start; gap: 10px; }
  .right-actions { width: 100%; flex-wrap: wrap; }
  .section-title-inline,
  .blog-dialog-header { flex-direction: column; }
  .hero-info h1 { font-size: 24px; }
  .dish-item { grid-template-columns: 1fr; }
  .blog-dialog-images { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
