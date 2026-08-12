import { categoryList, cityLocations, shops as mockShops } from '@/mock/data';
import { resolveImage } from '@/utils/image';

const mockShopMap = new Map(mockShops.map((shop) => [Number(shop.id), shop]));
const demoCityNames = ['北京', '上海', '广州', '深圳', '杭州'];
const demoShopOffsets = {
  '1-1': { x: 0.0010, y: 0.0010 },
  '1-2': { x: -0.0015, y: 0.0014 },
  '2-1': { x: 0.0018, y: -0.0012 },
  '2-2': { x: -0.0022, y: -0.0018 },
  '3-1': { x: -0.0013, y: 0.0016 },
  '3-2': { x: 0.0024, y: 0.0021 },
  '4-1': { x: 0.0022, y: 0.0014 },
  '4-2': { x: -0.0026, y: 0.0008 },
  '5-1': { x: -0.0020, y: -0.0010 },
  '5-2': { x: 0.0028, y: -0.0024 },
  '6-1': { x: 0.0026, y: -0.0018 },
  '6-2': { x: -0.0032, y: 0.0026 },
  '7-1': { x: -0.0024, y: 0.0020 },
  '7-2': { x: 0.0034, y: 0.0028 },
  '8-1': { x: 0.0030, y: 0.0004 },
  '8-2': { x: -0.0036, y: -0.0008 },
  '9-1': { x: -0.0030, y: -0.0022 },
  '9-2': { x: 0.0038, y: -0.0030 },
  '10-1': { x: 0.0006, y: -0.0028 },
  '10-2': { x: -0.0018, y: -0.0032 }
};
const legacyMockLocations = {
  1: { x: 116.4546, y: 39.9368 },
  2: { x: 116.4984, y: 39.9009 },
  3: { x: 116.4811, y: 39.9962 },
  4: { x: 116.4597, y: 39.9092 }
};
const featuredItemPresets = {
  1: [
    { name: '招牌双人套餐', desc: '适合两人到店体验', priceRate: 1.8 },
    { name: '人气单品', desc: '同类门店常见热门选择', priceRate: 0.6 },
    { name: '时令小食', desc: '具体供应请以门店当日信息为准', priceRate: 0.3 }
  ],
  2: [
    { name: '欢唱小包套餐', desc: '适合 2-4 人聚会', priceRate: 1 },
    { name: '黄金时段欢唱', desc: '热门时段建议提前预约', priceRate: 1.4 },
    { name: '饮品小食组合', desc: '具体内容以门店为准', priceRate: 0.5 }
  ],
  3: [
    { name: '设计师剪发', desc: '含基础洗护与造型', priceRate: 0.8 },
    { name: '染发体验', desc: '实际价格与发长、产品有关', priceRate: 1.6 },
    { name: '头发护理', desc: '适合日常修护', priceRate: 0.7 }
  ],
  4: [
    { name: '单次健身体验', desc: '到店前请确认可预约时段', priceRate: 0.5 },
    { name: '私教体验课', desc: '适合首次体测和动作指导', priceRate: 1 },
    { name: '月度训练计划', desc: '具体权益以门店为准', priceRate: 2.5 }
  ],
  5: [
    { name: '经典足疗', desc: '适合日常放松', priceRate: 0.8 },
    { name: '全身推拿', desc: '到店前请确认服务时长', priceRate: 1 },
    { name: '肩颈舒缓', desc: '具体服务以门店为准', priceRate: 0.6 }
  ],
  6: [
    { name: '基础面部护理', desc: '到店后根据肤质确认项目', priceRate: 0.8 },
    { name: '芳香舒缓 SPA', desc: '建议提前预约', priceRate: 1.1 },
    { name: '身体护理体验', desc: '具体用品和时长以门店为准', priceRate: 1 }
  ],
  7: [
    { name: '亲子单次入场', desc: '适合一大一小体验', priceRate: 1 },
    { name: '主题手作活动', desc: '活动场次请提前咨询', priceRate: 0.7 },
    { name: '亲子畅玩套餐', desc: '具体使用规则以门店为准', priceRate: 1.4 }
  ],
  8: [
    { name: '双人微醺套餐', desc: '请理性饮酒，未成年人请勿饮酒', priceRate: 1.2 },
    { name: '精酿体验组合', desc: '酒款以门店当日供应为准', priceRate: 0.8 },
    { name: '无酒精饮品', desc: '适合不饮酒人群', priceRate: 0.4 }
  ],
  9: [
    { name: '小型聚会套餐', desc: '适合朋友聚会或生日活动', priceRate: 1.2 },
    { name: '桌游娱乐套餐', desc: '具体设备与游戏以门店为准', priceRate: 0.8 },
    { name: '团建包场方案', desc: '人数与时段需提前确认', priceRate: 2.5 }
  ],
  10: [
    { name: '基础美甲', desc: '款式和卸甲费用请到店确认', priceRate: 0.8 },
    { name: '自然款美睫', desc: '根据眼型选择合适方案', priceRate: 1 },
    { name: '手足护理', desc: '具体服务内容以门店为准', priceRate: 0.6 }
  ]
};
const demoShopCovers = {
  1: '/demo-shops/food.svg',
  2: '/demo-shops/ktv.svg',
  3: '/demo-shops/hair.svg',
  4: '/demo-shops/fitness.svg',
  5: '/demo-shops/massage.svg',
  6: '/demo-shops/spa.svg',
  7: '/demo-shops/kids.svg',
  8: '/demo-shops/bar.svg',
  9: '/demo-shops/party.svg',
  10: '/demo-shops/nail.svg'
};

function fallbackCategoryMeta(name = '', index = 0) {
  const preset = categoryList.find((item) => name.includes(item.name) || item.name.includes(name));
  return preset || categoryList[index % categoryList.length];
}

function asFiniteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function inferDemoLocation(shopId) {
  const id = Number(shopId);
  if (legacyMockLocations[id]) {
    return legacyMockLocations[id];
  }
  if (!Number.isFinite(id) || id < 1000) {
    return null;
  }

  for (let cityOrder = 0; cityOrder < demoCityNames.length; cityOrder += 1) {
    const cityName = demoCityNames[cityOrder];
    const cityLocation = cityLocations[cityName];
    if (!cityLocation) {
      continue;
    }
    for (let typeId = 1; typeId <= 10; typeId += 1) {
      for (let seedOrder = 1; seedOrder <= 2; seedOrder += 1) {
        if (id !== 1000 + cityOrder * 100 + typeId * 10 + seedOrder) {
          continue;
        }
        const offset = demoShopOffsets[`${typeId}-${seedOrder}`];
        if (!offset) {
          return null;
        }
        return {
          x: Number((cityLocation.x + offset.x).toFixed(6)),
          y: Number((cityLocation.y + offset.y).toFixed(6))
        };
      }
    }
  }
  return null;
}

function cleanAddress(address) {
  return String(address || '').replace(/·/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildFeaturedItems(typeId, avgPrice, cover) {
  const basePrice = Math.max(1, Number(avgPrice || 0));
  return (featuredItemPresets[typeId] || featuredItemPresets[1]).map((item) => ({
    name: item.name,
    desc: item.desc,
    price: Math.max(1, Math.round(basePrice * item.priceRate)),
    image: cover || demoShopCovers[typeId] || demoShopCovers[1]
  }));
}

export function normalizeCategory(type, index = 0) {
  const meta = fallbackCategoryMeta(type?.name || '', index);
  return {
    id: Number(type?.id),
    name: type?.name || meta.name,
    icon: meta.icon,
    description: meta.description,
    rawIcon: type?.icon || ''
  };
}

export function normalizeCategories(list = []) {
  return list.map((item, index) => normalizeCategory(item, index));
}

export function normalizeShop(raw) {
  const shopId = Number(raw?.id);
  const typeId = Number(raw?.typeId || mockShopMap.get(shopId)?.typeId || 0);
  const isDemo = shopId >= 1000;
  const mock = mockShopMap.get(shopId) || {};
  const firstImage = raw?.images?.split(',')?.map((item) => item.trim())?.find(Boolean);
  const normalizedScore = raw?.score == null ? mock.score || 4.5 : Number(raw.score) > 5 ? Number(raw.score) / 10 : Number(raw.score);
  const distanceValue = raw?.distance == null ? mock.distance || '附近' : formatDistance(raw.distance);
  const inferredLocation = inferDemoLocation(shopId);
  const x = asFiniteNumber(raw?.x ?? mock.x) ?? inferredLocation?.x ?? null;
  const y = asFiniteNumber(raw?.y ?? mock.y) ?? inferredLocation?.y ?? null;
  const cover = resolveImage(firstImage, mock.cover || demoShopCovers[typeId]);
  const avgPrice = Number(raw?.avgPrice ?? mock.price ?? 0);
  const hasCuratedItems = Array.isArray(mock.dishes) && mock.dishes.length > 0;

  return {
    id: shopId,
    isDemo,
    dataNotice: isDemo ? '本地演示门店，名称、地址和经营信息不代表真实商家。' : '',
    coordinateSystem: isDemo ? 'wgs84' : 'gcj02',
    typeId,
    category: mock.category || '',
    name: raw?.name || mock.name || '未命名商铺',
    score: Number(Number(normalizedScore).toFixed(1)),
    price: avgPrice,
    distance: distanceValue,
    tags: mock.tags || [raw?.area, raw?.openHours].filter(Boolean),
    cover,
    status: mock.status || '营业中',
    phone: mock.phone || '暂未提供',
    address: cleanAddress(raw?.address || mock.address) || '暂无地址',
    x,
    y,
    recommendText: mock.recommendText || buildRecommendText(raw),
    dishes: hasCuratedItems ? mock.dishes : buildFeaturedItems(typeId, avgPrice, cover),
    featuredItemsSource: hasCuratedItems ? 'curated' : 'sample',
    offers: mock.offers || [],
    comments: mock.comments || [],
    sold: Number(raw?.sold || 0),
    commentCount: Number(raw?.comments || mock.comments?.length || 0),
    openHours: raw?.openHours || mock.openHours || '营业时间以门店为准',
    raw
  };
}

export function mergeShopDetail(raw) {
  return normalizeShop(raw);
}

function formatDistance(distance) {
  const value = Number(distance);
  if (Number.isNaN(value)) {
    return String(distance);
  }
  if (value < 1000) {
    return `${Math.round(value)}m`;
  }
  return `${(value / 1000).toFixed(1)}km`;
}

function buildRecommendText(raw) {
  const sold = raw?.sold ? `销量 ${raw.sold}` : '口碑不错';
  const comments = raw?.comments ? `评论 ${raw.comments}` : '适合打卡';
  return `${sold}，${comments}，值得一试。`;
}
