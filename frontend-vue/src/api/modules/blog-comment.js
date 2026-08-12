import request from '@/api/request';

export const blogCommentApi = {
  listByBlog(blogId, current = 1) {
    return request({
      url: '/blog-comments/of/blog',
      method: 'get',
      params: { blogId, current }
    });
  },
  listMine(current = 1) {
    return request({
      url: '/blog-comments/of/me',
      method: 'get',
      params: { current }
    });
  },
  create(data) {
    return request({
      url: '/blog-comments',
      method: 'post',
      data
    });
  }
};
