import request from '@/api/request';
import { mergeShopDetail } from '@/utils/shop';

export const shopFavoriteApi = {
  listIds() {
    return request({
      url: '/shop-favorites/ids',
      method: 'get'
    });
  },
  async list(current = 1) {
    const shops = await request({
      url: '/shop-favorites/list',
      method: 'get',
      params: { current }
    });
    return (shops || []).map((shop) => mergeShopDetail(shop));
  },
  update(shopId, favorite) {
    return request({
      url: `/shop-favorites/${shopId}/${favorite}`,
      method: 'put'
    });
  },
  clear() {
    return request({
      url: '/shop-favorites',
      method: 'delete'
    });
  }
};
