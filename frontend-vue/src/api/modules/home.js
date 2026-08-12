import request from '@/api/request';
import { cityLocations, cityOptions } from '@/mock/data';
import { normalizeCategories, normalizeShop } from '@/utils/shop';

const PAGE_SIZE = 10;

function resolveCityLocation(city, currentLocation) {
  const locationX = Number(currentLocation?.x);
  const locationY = Number(currentLocation?.y);
  if (Number.isFinite(locationX) && Number.isFinite(locationY)) {
    return {
      x: locationX,
      y: locationY
    };
  }
  const cityLocation = cityLocations[city];
  if (!cityLocation) {
    return {};
  }
  return {
    x: cityLocation.x,
    y: cityLocation.y
  };
}

export const homeApi = {
  async getCategories() {
    const list = await request({
      url: '/shop-type/list',
      method: 'get'
    });
    return normalizeCategories(list || []);
  },

  async getHomeData(params = {}) {
    const categories = await this.getCategories();
    const currentPage = Number(params.page || 1);
    const keyword = (params.keyword || '').trim();
    const currentTypeId = params.typeId || categories[0]?.id;

    let shopList = [];
    if (keyword) {
      shopList = await request({
        url: '/shop/of/name',
        method: 'get',
        params: {
          name: keyword,
          current: currentPage,
          ...resolveCityLocation(params.city, params.location)
        }
      });
    } else if (currentTypeId) {
      shopList = await request({
        url: '/shop/of/type',
        method: 'get',
        params: {
          typeId: currentTypeId,
          current: currentPage,
          ...resolveCityLocation(params.city, params.location)
        }
      });
    }

    const shops = (shopList || []).map((item) => normalizeShop(item));
    return {
      city: params.city || '北京',
      cityOptions,
      categories,
      currentTypeId,
      banners: shops.slice(0, 3),
      shops,
      hasMore: shops.length >= PAGE_SIZE
    };
  },

  async searchShops(params = {}) {
    const currentPage = Number(params.page || 1);
    const keyword = (params.keyword || '').trim();
    const location = resolveCityLocation(params.city, params.location);
    let list = [];

    if (params.category) {
      list = await request({
        url: '/shop/of/type',
        method: 'get',
        params: {
          typeId: params.category,
          current: currentPage,
          name: keyword || undefined,
          ...location
        }
      });
    } else {
      list = await request({
        url: '/shop/of/name',
        method: 'get',
        params: {
          name: keyword,
          current: currentPage,
          ...location
        }
      });
    }

    return {
      list: (list || []).map((item) => normalizeShop(item)),
      hasMore: (list || []).length >= PAGE_SIZE
    };
  }
};
