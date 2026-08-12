import request from '@/api/request';

function normalizeBlog(blog) {
  if (!blog || typeof blog !== 'object') {
    return blog;
  }
  const rawTitle = String(blog.title || '');
  const rawName = String(blog.name || '');
  return {
    ...blog,
    title: rawTitle.replace(/^\[AI-SEED\]\s*/i, ''),
    name: /^user_[a-z0-9]+$/i.test(rawName) ? '体验用户' : rawName
  };
}

function normalizeBlogs(list) {
  return Array.isArray(list) ? list.map(normalizeBlog) : [];
}

export const blogApi = {
  async getHot(current = 1) {
    const list = await request({
      url: '/blog/hot',
      method: 'get',
      params: { current }
    });
    return normalizeBlogs(list);
  },
  async getMy(current = 1) {
    const list = await request({
      url: '/blog/of/me',
      method: 'get',
      params: { current }
    });
    return normalizeBlogs(list);
  },
  async getByShop(shopId, current = 1) {
    const list = await request({
      url: '/blog/of/shop',
      method: 'get',
      params: { shopId, current }
    });
    return normalizeBlogs(list);
  },
  async getFollowFeed(lastId = Date.now(), offset = 0) {
    const result = await request({
      url: '/blog/of/follow',
      method: 'get',
      params: { lastId, offset }
    });
    return {
      ...result,
      list: normalizeBlogs(result?.list)
    };
  },
  create(data) {
    return request({
      url: '/blog',
      method: 'post',
      data
    });
  },
  toggleLike(id) {
    return request({
      url: `/blog/like/${id}`,
      method: 'put'
    });
  },
  getLikes(id) {
    return request({
      url: `/blog/likes/${id}`,
      method: 'get'
    });
  },
  async getDetail(id) {
    const blog = await request({
      url: `/blog/${id}`,
      method: 'get'
    });
    return normalizeBlog(blog);
  }
};
