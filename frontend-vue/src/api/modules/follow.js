import request from '@/api/request';

export const followApi = {
  follow(userId, isFollow) {
    return request({
      url: `/follow/${userId}/${isFollow}`,
      method: 'put'
    });
  },
  isFollow(userId) {
    return request({
      url: `/follow/or/not/${userId}`,
      method: 'get'
    });
  },
  common(userId) {
    return request({
      url: `/follow/common/${userId}`,
      method: 'get'
    });
  }
};
