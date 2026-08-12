<template>
  <section class="blog-comments-panel">
    <div class="comment-head">
      <strong>评论 {{ displayCount }}</strong>
      <el-button size="small" text :loading="loading" @click="loadComments">刷新</el-button>
    </div>

    <div class="comment-editor">
      <el-input
        v-model="content"
        type="textarea"
        :rows="2"
        maxlength="255"
        show-word-limit
        resize="none"
        placeholder="写下你的看法"
      />
      <el-button type="primary" :loading="submitting" @click="submitComment">发表评论</el-button>
    </div>

    <div class="comment-list">
      <article v-for="comment in comments" :key="comment.id" class="comment-row">
        <el-avatar :src="resolveImage(comment.icon, defaultAvatar)" :size="30" />
        <div>
          <div class="comment-meta">
            <strong>{{ comment.name || '匿名用户' }}</strong>
            <span>{{ formatTime(comment.createTime) }}</span>
          </div>
          <p>{{ comment.content }}</p>
        </div>
      </article>
      <div v-if="!loading && !comments.length" class="empty-comment">暂时还没有评论</div>
    </div>
  </section>
</template>

<script setup>
import { ElMessage } from 'element-plus';
import { blogCommentApi } from '@/api/modules/blog-comment';
import { useUserStore } from '@/store/user';
import { DEFAULT_AVATAR, resolveImage } from '@/utils/image';

const props = defineProps({
  blogId: {
    type: [Number, String],
    required: true
  },
  initialCount: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits(['created']);
const userStore = useUserStore();
const comments = ref([]);
const content = ref('');
const loading = ref(false);
const submitting = ref(false);
const localCount = ref(props.initialCount);
const defaultAvatar = DEFAULT_AVATAR;

const displayCount = computed(() => Math.max(localCount.value, comments.value.length));

watch(
  () => props.blogId,
  () => {
    localCount.value = props.initialCount;
    content.value = '';
    loadComments();
  },
  { immediate: true }
);

watch(
  () => props.initialCount,
  (value) => {
    localCount.value = value;
  }
);

async function loadComments() {
  if (!props.blogId) {
    comments.value = [];
    return;
  }
  loading.value = true;
  try {
    comments.value = await blogCommentApi.listByBlog(props.blogId, 1).catch(() => []);
  } finally {
    loading.value = false;
  }
}

async function submitComment() {
  const text = content.value.trim();
  if (!userStore.isLoggedIn) {
    userStore.openLoginDialog();
    return;
  }
  if (!text) {
    ElMessage.warning('请先输入评论内容');
    return;
  }
  submitting.value = true;
  try {
    const comment = await blogCommentApi.create({
      blogId: Number(props.blogId),
      content: text
    });
    comments.value = [...comments.value, comment];
    localCount.value += 1;
    content.value = '';
    emit('created', comment);
    ElMessage.success('评论发布成功');
  } catch (error) {
    ElMessage.error(error?.message || '评论发布失败');
  } finally {
    submitting.value = false;
  }
}

function formatTime(value) {
  if (!value) return '刚刚';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
</script>

<style scoped lang="scss">
.blog-comments-panel {
  display: grid;
  gap: 12px;
  padding: 12px;
  border-radius: 10px;
  background: #fffaf7;
}

.comment-head,
.comment-editor {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.comment-head {
  align-items: center;
  justify-content: space-between;
}

.comment-editor {
  align-items: stretch;
}

.comment-editor .el-button {
  flex: 0 0 auto;
}

.comment-list {
  display: grid;
  gap: 10px;
}

.comment-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
}

.comment-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: #999;
  font-size: 13px;
}

.comment-meta strong {
  color: #333;
}

.comment-row p {
  margin: 4px 0 0;
  color: #555;
  line-height: 1.7;
  word-break: break-word;
}

.empty-comment {
  color: #999;
  font-size: 13px;
}

@media (max-width: 767px) {
  .comment-editor {
    flex-direction: column;
  }
}
</style>
