USE `hm-dianping`;
SET NAMES utf8mb4;

INSERT INTO tb_shop_type (
  id, name, icon, sort, create_time, update_time
) VALUES
  (1, '美食', '/types/ms.png', 1, NOW(), NOW()),
  (2, 'KTV', '/types/KTV.png', 2, NOW(), NOW()),
  (3, '丽人·美发', '/types/lrmf.png', 3, NOW(), NOW()),
  (10, '美睫·美甲', '/types/mjmj.png', 4, NOW(), NOW()),
  (5, '按摩·足疗', '/types/amzl.png', 5, NOW(), NOW()),
  (6, '美容SPA', '/types/spa.png', 6, NOW(), NOW()),
  (7, '亲子游乐', '/types/qzyl.png', 7, NOW(), NOW()),
  (8, '酒吧', '/types/jiuba.png', 8, NOW(), NOW()),
  (9, '轰趴馆', '/types/hpg.png', 9, NOW(), NOW()),
  (4, '健身运动', '/types/jsyd.png', 10, NOW(), NOW())
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  icon = VALUES(icon),
  sort = VALUES(sort),
  update_time = VALUES(update_time);

REPLACE INTO tb_shop (
  id, name, type_id, images, area, address, x, y, avg_price, sold, comments, score, open_hours, create_time, update_time
)
SELECT
  1000 + city.city_order * 100 + shop_type_seed.type_id * 10 + shop_type_seed.seed_order AS id,
  CONCAT(city.city_name, shop_type_seed.shop_name) AS name,
  shop_type_seed.type_id,
  CONCAT('/demo-shops/', shop_type_seed.image_name) AS images,
  city.area,
  CONCAT(city.city_name, city.area, shop_type_seed.address_suffix) AS address,
  city.x + shop_type_seed.offset_x AS x,
  city.y + shop_type_seed.offset_y AS y,
  shop_type_seed.avg_price,
  2600 + city.city_order * 260 + shop_type_seed.sold_offset AS sold,
  180 + city.city_order * 35 + shop_type_seed.comment_offset AS comments,
  shop_type_seed.score,
  shop_type_seed.open_hours,
  NOW(),
  NOW()
FROM (
  SELECT 0 AS city_order, '北京' AS city_name, '朝阳区' AS area, 116.4074 AS x, 39.9042 AS y
  UNION ALL SELECT 1, '上海', '静安区', 121.4737, 31.2304
  UNION ALL SELECT 2, '广州', '天河区', 113.2644, 23.1291
  UNION ALL SELECT 3, '深圳', '南山区', 114.0579, 22.5431
  UNION ALL SELECT 4, '杭州', '拱墅区', 120.1551, 30.2741
) city
CROSS JOIN (
  SELECT 1 AS seed_order, 1 AS type_id, '城市烟火小馆' AS shop_name, 'food.svg' AS image_name, '·街区美食中心A座' AS address_suffix, 0.0010 AS offset_x, 0.0010 AS offset_y, 82 AS avg_price, 120 AS sold_offset, 22 AS comment_offset, 47 AS score, '10:00-22:00' AS open_hours
  UNION ALL SELECT 2, 1, '巷口牛肉粉小炒', 'food.svg', '·街区美食中心B座', -0.0015, 0.0014, 54, 210, 36, 46, '09:30-23:00'
  UNION ALL SELECT 1, 2, '星声量贩KTV', 'ktv.svg', '·潮流娱乐广场4层', 0.0018, -0.0012, 96, 260, 48, 46, '12:00-02:00'
  UNION ALL SELECT 2, 2, '夜光麦霸K歌馆', 'ktv.svg', '·夜娱街区B1层', -0.0022, -0.0018, 78, 310, 56, 45, '14:00-03:00'
  UNION ALL SELECT 1, 3, '云剪造型沙龙', 'hair.svg', '·生活美学街区12号', -0.0013, 0.0016, 168, 340, 62, 48, '10:00-21:30'
  UNION ALL SELECT 2, 3, '一川Hair Lab', 'hair.svg', '·设计师工作室3层', 0.0024, 0.0021, 210, 290, 51, 47, '10:30-21:00'
  UNION ALL SELECT 1, 4, 'ShapeLab健身工作室', 'fitness.svg', '·运动中心B1层', 0.0022, 0.0014, 188, 380, 64, 47, '07:00-22:30'
  UNION ALL SELECT 2, 4, 'FlowPlus瑜伽普拉提', 'fitness.svg', '·阳光运动馆2层', -0.0026, 0.0008, 198, 330, 58, 48, '08:00-21:30'
  UNION ALL SELECT 1, 5, '松间足道馆', 'massage.svg', '·社区商业街2层', -0.0020, -0.0010, 139, 360, 68, 46, '11:00-24:00'
  UNION ALL SELECT 2, 5, '归元推拿理疗', 'massage.svg', '·健康生活馆1层', 0.0028, -0.0024, 168, 315, 55, 47, '10:30-23:30'
  UNION ALL SELECT 1, 6, '沐光美容SPA', 'spa.svg', '·城市会客厅3层', 0.0026, -0.0018, 298, 390, 70, 49, '10:00-22:00'
  UNION ALL SELECT 2, 6, '栖谷芳疗会所', 'spa.svg', '·芳疗空间5层', -0.0032, 0.0026, 358, 285, 49, 48, '10:00-22:30'
  UNION ALL SELECT 1, 7, '小星球亲子乐园', 'kids.svg', '·亲子成长中心1层', -0.0024, 0.0020, 118, 420, 76, 48, '09:30-20:30'
  UNION ALL SELECT 2, 7, '奇趣森林儿童馆', 'kids.svg', '·森林主题馆2层', 0.0034, 0.0028, 136, 365, 63, 47, '09:30-21:00'
  UNION ALL SELECT 1, 8, 'BlueHour音乐酒吧', 'bar.svg', '·夜生活街区8号', 0.0030, 0.0004, 156, 450, 80, 46, '18:00-02:00'
  UNION ALL SELECT 2, 8, '霓虹小酌精酿', 'bar.svg', '·霓虹巷16号', -0.0036, -0.0008, 138, 385, 66, 47, '17:30-01:30'
  UNION ALL SELECT 1, 9, '盒子派对轰趴馆', 'party.svg', '·团建派对空间5层', -0.0030, -0.0022, 228, 410, 74, 47, '10:00-24:00'
  UNION ALL SELECT 2, 9, '屋顶剧本轰趴', 'party.svg', '·露台派对空间顶层', 0.0038, -0.0030, 258, 350, 61, 46, '11:00-01:00'
  UNION ALL SELECT 1, 10, '星月美甲美睫', 'nail.svg', '·精致生活馆2层', 0.0006, -0.0028, 126, 430, 78, 48, '10:00-21:30'
  UNION ALL SELECT 2, 10, '光屿美睫手作', 'nail.svg', '·手作美学空间1层', -0.0018, -0.0032, 148, 335, 59, 47, '10:30-21:30'
) shop_type_seed;

INSERT INTO tb_voucher (
  id, shop_id, title, sub_title, rules, pay_value, actual_value, type, status, create_time, update_time
) VALUES (
  2, 1, '限时秒杀券', '本地演示秒杀券', '限时活动\\n每人限购一张\\n秒杀成功后15分钟内完成模拟支付', 990, 5000, 1, 1, '2026-07-01 00:00:00', '2026-07-01 00:00:00'
) ON DUPLICATE KEY UPDATE
  shop_id = VALUES(shop_id),
  title = VALUES(title),
  sub_title = VALUES(sub_title),
  rules = VALUES(rules),
  pay_value = VALUES(pay_value),
  actual_value = VALUES(actual_value),
  type = VALUES(type),
  status = VALUES(status),
  update_time = VALUES(update_time);

INSERT INTO tb_seckill_voucher (
  voucher_id, stock, create_time, begin_time, end_time, update_time
) VALUES (
  2, 100, '2026-07-01 00:00:00', '2026-07-01 00:00:00', '2026-12-31 23:59:59', '2026-07-01 00:00:00'
) ON DUPLICATE KEY UPDATE
  stock = VALUES(stock),
  begin_time = VALUES(begin_time),
  end_time = VALUES(end_time),
  update_time = VALUES(update_time);
