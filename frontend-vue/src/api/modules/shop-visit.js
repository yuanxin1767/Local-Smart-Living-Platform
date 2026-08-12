import request from '@/api/request';
import { mergeShopDetail } from '@/utils/shop';

export const shopVisitApi = {
  record(shopId) {
    return request({
      url: `/shop-visits/${shopId}`,
      method: 'post'
    });
  },
  async list(current = 1) {
    const shops = await request({
      url: '/shop-visits/list',
      method: 'get',
      params: { current }
    });
    return (shops || []).map((shop) => mergeShopDetail(shop));
  },
  clear() {
    return request({
      url: '/shop-visits',
      method: 'delete'
    });
  }
};
