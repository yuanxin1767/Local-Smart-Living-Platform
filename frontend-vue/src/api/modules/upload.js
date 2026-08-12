import request from '@/api/request';

export const uploadApi = {
  uploadBlogImage(file) {
    const data = new FormData();
    data.append('file', file);
    return request({
      url: '/upload/blog',
      method: 'post',
      data,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  deleteBlogImage(name) {
    return request({
      url: '/upload/blog/delete',
      method: 'get',
      params: { name }
    });
  }
};
