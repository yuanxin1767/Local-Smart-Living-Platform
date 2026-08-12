import request from '@/api/request';

export const searchHistoryApi = {
  record(keyword) {
    return request({
      url: '/search-history/record',
      method: 'post',
      params: { keyword }
    });
  },
  mine() {
    return request({
      url: '/search-history/mine',
      method: 'get'
    });
  },
  hot() {
    return request({
      url: '/search-history/hot',
      method: 'get'
    });
  },
  clearMine() {
    return request({
      url: '/search-history/mine',
      method: 'delete'
    });
  }
};
