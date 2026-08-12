import { defineStore } from 'pinia';
import { userApi } from '@/api/modules/user';
import { voucherApi } from '@/api/modules/voucher';
import { shopFavoriteApi } from '@/api/modules/shop-favorite';
import { cityLocations } from '@/mock/data';
import { DEFAULT_AVATAR, resolveImage } from '@/utils/image';

const TOKEN_KEY = 'hm-dianping-token';
const FAVORITES_KEY = 'hm-dianping-favorites';
const ORDERS_KEY = 'hm-dianping-orders';
const ADDRESSES_KEY = 'hm-dianping-addresses';
const USER_LOCATION_KEY = 'hm-dianping-user-location';
const CITY_KEY = 'hm-dianping-city';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readStoredCity() {
  const city = localStorage.getItem(CITY_KEY);
  return city && cityLocations[city] ? city : '北京';
}

function sortOrders(list) {
  return [...list].sort((left, right) => new Date(right.updateTime || right.createdTime || 0) - new Date(left.updateTime || left.createdTime || 0));
}

function formatMoneyFromCents(value) {
  if (value == null || value === '') {
    return '';
  }
  return (Number(value) / 100).toFixed(2);
}

function normalizeBackendOrder(order) {
  return {
    orderId: String(order.orderId),
    shopId: order.shopId,
    shopName: order.shopName || '未知店铺',
    voucherId: order.voucherId,
    voucherTitle: order.voucherTitle || '代金券订单',
    voucherType: order.voucherType,
    asyncCreated: Number(order.voucherType) === 1,
    payAmount: formatMoneyFromCents(order.payValue),
    actualAmount: formatMoneyFromCents(order.actualValue),
    payType: order.payType,
    status: Number(order.status ?? 1),
    createdTime: order.createdTime,
    updateTime: order.updateTime || order.createdTime,
    payTime: order.payTime
  };
}

function resolveScopedKey(baseKey, userId) {
  return `${baseKey}:${userId || 'guest'}`;
}

function normalizePoint(point) {
  const x = Number(point?.x);
  const y = Number(point?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return {
    ...point,
    x,
    y
  };
}

function buildLocationError(error) {
  if (!error) {
    return '定位失败，请稍后重试';
  }
  if (error.code === 1) {
    return '浏览器定位权限被拒绝';
  }
  if (error.code === 2) {
    return '暂时无法获取当前位置';
  }
  if (error.code === 3) {
    return '获取当前位置超时';
  }
  return error.message || '定位失败，请稍后重试';
}

/**
 * 用户状态：
 * 1. 保存 token / 当前用户信息
 * 2. 维护登录弹窗开关
 * 3. 同步服务端收藏/订单，并保存地址等本地界面状态
 */
export const useUserStore = defineStore('user', {
  state: () => ({
    city: readStoredCity(),
    userLocation: normalizePoint(readJson(USER_LOCATION_KEY, null)),
    locating: false,
    locationError: '',
    token: localStorage.getItem(TOKEN_KEY) || '',
    profile: null,
    signCount: 0,
    loginDialogVisible: false,
    favoriteShopIds: [],
    orderHistory: [],
    addressList: []
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token && state.profile?.id),
    displayAvatar: (state) => state.profile?.avatar || DEFAULT_AVATAR,
    displayName: (state) => state.profile?.nickname || '点击登录',
    isFavorite: (state) => (shopId) => state.favoriteShopIds.includes(Number(shopId)),
    effectiveLocation: (state) => {
      const browserLocation = normalizePoint(state.userLocation);
      if (browserLocation) {
        return {
          ...browserLocation,
          source: 'browser',
          label: '我的当前位置'
        };
      }
      const cityLocation = cityLocations[state.city];
      if (!cityLocation) {
        return null;
      }
      return {
        x: cityLocation.x,
        y: cityLocation.y,
        source: 'city',
        label: `${state.city}城市坐标`
      };
    },
    locationTitle() {
      return this.effectiveLocation?.source === 'browser' ? '我的当前位置' : `${this.city}城市坐标`;
    },
    locationSubtitle() {
      const location = this.effectiveLocation;
      if (!location) {
        return '暂未设置坐标';
      }
      const coords = `${Number(location.x).toFixed(4)}, ${Number(location.y).toFixed(4)}`;
      if (location.source === 'browser') {
        const accuracy = Number.isFinite(Number(location.accuracy)) ? `精度约 ${Math.round(Number(location.accuracy))} 米` : '浏览器定位';
        return `${coords} · ${accuracy}`;
      }
      return coords;
    }
  },
  actions: {
    async initAuth() {
      if (!this.token) {
        this.resetLocalUserState();
        return;
      }
      try {
        await this.fetchMe();
        this.loadUserScopedState();
        await this.refreshFavorites();
        await this.fetchSignCount();
      } catch {
        this.clearAuth();
      }
    },
    setCity(city) {
      if (!cityLocations[city]) {
        return;
      }
      this.city = city;
      localStorage.setItem(CITY_KEY, city);
    },
    async useCurrentLocation() {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const message = '当前浏览器不支持定位';
        this.locationError = message;
        throw new Error(message);
      }

      this.locating = true;
      this.locationError = '';
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
          });
        });
        const location = normalizePoint({
          x: Number(position.coords.longitude.toFixed(6)),
          y: Number(position.coords.latitude.toFixed(6)),
          accuracy: position.coords.accuracy,
          updatedAt: new Date().toISOString()
        });
        this.userLocation = location;
        writeJson(USER_LOCATION_KEY, location);
        return location;
      } catch (error) {
        const message = buildLocationError(error);
        this.locationError = message;
        throw new Error(message);
      } finally {
        this.locating = false;
      }
    },
    clearCurrentLocation() {
      this.userLocation = null;
      this.locationError = '';
      localStorage.removeItem(USER_LOCATION_KEY);
    },
    openLoginDialog() {
      this.loginDialogVisible = true;
    },
    closeLoginDialog() {
      this.loginDialogVisible = false;
    },
    async sendCode(phone) {
      return await userApi.sendCode(phone);
    },
    async login(form) {
      const token = await userApi.login(form);
      this.token = token;
      localStorage.setItem(TOKEN_KEY, token);
      this.resetLocalUserState();
      await this.fetchMe();
      this.loadUserScopedState();
      await this.refreshFavorites();
      await this.fetchSignCount();
      this.loginDialogVisible = false;
    },
    async fetchMe() {
      const me = await userApi.getMe();
      this.profile = me
        ? {
            id: me.id,
            nickname: me.nickName,
            avatar: resolveImage(me.icon, DEFAULT_AVATAR)
          }
        : null;
      if (!this.profile) {
        this.resetLocalUserState();
      }
      return this.profile;
    },
    async fetchSignCount() {
      this.signCount = (await userApi.getSignCount().catch(() => 0)) || 0;
      return this.signCount;
    },
    async signToday() {
      await userApi.sign();
      await this.fetchSignCount();
    },
    getScopedStorageKey(baseKey) {
      return resolveScopedKey(baseKey, this.profile?.id);
    },
    loadUserScopedState() {
      this.favoriteShopIds = readJson(this.getScopedStorageKey(FAVORITES_KEY), []);
      this.orderHistory = sortOrders(readJson(this.getScopedStorageKey(ORDERS_KEY), []));
      this.addressList = readJson(this.getScopedStorageKey(ADDRESSES_KEY), []);
    },
    async refreshFavorites() {
      if (!this.isLoggedIn) {
        return this.favoriteShopIds;
      }
      const ids = await shopFavoriteApi.listIds().catch(() => null);
      if (!Array.isArray(ids)) {
        return this.favoriteShopIds;
      }
      this.favoriteShopIds = ids.map((id) => Number(id)).filter((id) => Number.isFinite(id));
      this.persistFavorites();
      return this.favoriteShopIds;
    },
    async fetchFavoriteShops() {
      if (!this.isLoggedIn) {
        return [];
      }
      const shops = await shopFavoriteApi.list(1);
      this.favoriteShopIds = shops.map((shop) => Number(shop.id)).filter((id) => Number.isFinite(id));
      this.persistFavorites();
      return shops;
    },
    async refreshOrders() {
      if (!this.isLoggedIn) {
        return this.orderHistory;
      }
      const list = await voucherApi.listMyOrders(1).catch(() => null);
      if (!Array.isArray(list)) {
        return this.orderHistory;
      }
      this.orderHistory = sortOrders(list.map(normalizeBackendOrder));
      this.persistOrders();
      return this.orderHistory;
    },
    async cancelOrder(orderId) {
      await voucherApi.cancelOrder(orderId);
      this.updateOrder(orderId, { status: 4 });
      await this.refreshOrders();
    },
    resetLocalUserState() {
      this.favoriteShopIds = [];
      this.orderHistory = [];
      this.addressList = [];
    },
    persistFavorites() {
      writeJson(this.getScopedStorageKey(FAVORITES_KEY), this.favoriteShopIds);
    },
    persistOrders() {
      this.orderHistory = sortOrders(this.orderHistory);
      writeJson(this.getScopedStorageKey(ORDERS_KEY), this.orderHistory);
    },
    persistAddresses() {
      writeJson(this.getScopedStorageKey(ADDRESSES_KEY), this.addressList);
    },
    clearAuth() {
      this.token = '';
      this.profile = null;
      this.signCount = 0;
      this.resetLocalUserState();
      localStorage.removeItem(TOKEN_KEY);
    },
    async logout() {
      if (this.token) {
        await userApi.logout().catch(() => {});
      }
      this.clearAuth();
    },
    async toggleFavorite(shopId) {
      const targetId = Number(shopId);
      const nextFavorite = !this.favoriteShopIds.includes(targetId);
      if (this.isLoggedIn) {
        await shopFavoriteApi.update(targetId, nextFavorite);
      }
      if (!nextFavorite) {
        this.favoriteShopIds = this.favoriteShopIds.filter((id) => id !== targetId);
        this.persistFavorites();
        return false;
      }
      this.favoriteShopIds.push(targetId);
      this.persistFavorites();
      return true;
    },
    async clearFavorites() {
      if (this.isLoggedIn) {
        await shopFavoriteApi.clear();
      }
      this.favoriteShopIds = [];
      this.persistFavorites();
    },
    recordOrder(order) {
      const orderId = String(order.orderId);
      const nextOrder = {
        createdTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
        ...order,
        orderId,
        status: Number(order.status ?? 1)
      };
      const currentIndex = this.orderHistory.findIndex((item) => String(item.orderId) === orderId);
      if (currentIndex >= 0) {
        this.orderHistory.splice(currentIndex, 1, {
          ...this.orderHistory[currentIndex],
          ...nextOrder
        });
      } else {
        this.orderHistory.unshift(nextOrder);
      }
      this.persistOrders();
    },
    updateOrder(orderId, patch = {}) {
      const targetId = String(orderId);
      this.orderHistory = this.orderHistory.map((item) => {
        if (String(item.orderId) !== targetId) {
          return item;
        }
        return {
          ...item,
          ...patch,
          updateTime: new Date().toISOString()
        };
      });
      this.persistOrders();
    },
    clearOrders() {
      this.orderHistory = [];
      this.persistOrders();
    },
    addAddress(address) {
      this.addressList.unshift({
        id: Date.now(),
        city: address.city || this.city,
        contact: address.contact || '默认联系人',
        phone: address.phone || '',
        detail: address.detail || '',
        createdTime: new Date().toISOString()
      });
      this.persistAddresses();
    },
    removeAddress(addressId) {
      this.addressList = this.addressList.filter((item) => Number(item.id) !== Number(addressId));
      this.persistAddresses();
    }
  }
});
