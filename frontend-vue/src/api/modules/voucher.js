import request from '@/api/request';

export const voucherApi = {
  listByShop(shopId) {
    return request({
      url: `/voucher/list/${shopId}`,
      method: 'get'
    });
  },
  buy(voucherId) {
    return request({
      url: `/voucher-order/buy/${voucherId}`,
      method: 'post'
    });
  },
  seckill(voucherId) {
    return request({
      url: `/voucher-order/seckill/${voucherId}`,
      method: 'post'
    });
  },
  listMyOrders(current = 1) {
    return request({
      url: '/voucher-order/of/me',
      method: 'get',
      params: { current }
    });
  },
  cancelOrder(orderId) {
    return request({
      url: `/voucher-order/cancel/${orderId}`,
      method: 'put'
    });
  }
};
