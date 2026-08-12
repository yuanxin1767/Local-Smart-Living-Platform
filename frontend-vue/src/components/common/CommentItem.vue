<template>
  <article class="comment-item">
    <div class="header">
      <div class="user-info">
        <el-avatar :src="resolveImage(comment.avatar, defaultAvatar)" :size="42" />
        <div>
          <strong>{{ comment.user }}</strong>
          <el-rate :model-value="comment.score" disabled size="small" />
        </div>
      </div>
    </div>

    <p class="content">{{ comment.content }}</p>

    <div v-if="comment.images?.length" class="image-list">
      <img
        v-for="(image, index) in comment.images"
        :key="`${image}-${index}`"
        :src="image"
        alt="评论图片"
        @error="useFallbackImage($event, index)"
      />
    </div>

    <div v-if="comment.blogId" class="comment-actions">
      <el-button size="small" @click="$emit('detail', comment)">查看详情</el-button>
      <el-button
        size="small"
        :type="comment.isLike ? 'success' : 'primary'"
        plain
        @click="$emit('like', comment)"
      >
        {{ comment.isLike ? '已点赞' : '点赞' }} {{ comment.liked || 0 }}
      </el-button>
      <el-button
        v-if="comment.canFollow"
        size="small"
        :type="comment.isFollow ? 'success' : 'primary'"
        plain
        @click="$emit('follow', comment)"
      >
        {{ comment.isFollow ? '已关注' : '关注作者' }}
      </el-button>
    </div>
  </article>
</template>

<script setup>
import commentHotpot1 from '@/assets/images/comment-hotpot-1.svg';
import commentHotpot2 from '@/assets/images/comment-hotpot-2.svg';
import commentHotpot3 from '@/assets/images/comment-hotpot-3.svg';
import commentDessert1 from '@/assets/images/comment-dessert-1.svg';
import { DEFAULT_AVATAR, resolveImage } from '@/utils/image';

defineProps({
  comment: {
    type: Object,
    required: true
  }
});

defineEmits(['detail', 'like', 'follow']);

const fallbackImages = [commentHotpot1, commentHotpot2, commentHotpot3, commentDessert1];
const defaultAvatar = DEFAULT_AVATAR;

function useFallbackImage(event, index) {
  const target = event.currentTarget;
  if (target.dataset.fallbackApplied) {
    return;
  }
  target.dataset.fallbackApplied = 'true';
  target.src = fallbackImages[index % fallbackImages.length];
}
</script>

<style scoped lang="scss">
.comment-item {
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
}

.header,
.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.content {
  margin: 12px 0;
  line-height: 1.8;
  color: #555;
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.image-list img {
  width: 92px;
  height: 92px;
  border-radius: 10px;
  object-fit: cover;
  background: #fff4eb;
}

.comment-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
</style>
