package com.hmdp.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.conditions.query.QueryChainWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.hmdp.dto.Result;
import com.hmdp.entity.Shop;
import com.hmdp.mapper.ShopMapper;
import com.hmdp.service.IShopService;
import com.hmdp.utils.CacheClient;
import com.hmdp.utils.SystemConstants;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RBloomFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.geo.Point;
import org.springframework.data.geo.Distance;
import org.springframework.data.geo.GeoResult;
import org.springframework.data.geo.GeoResults;
import org.springframework.data.redis.connection.RedisGeoCommands;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.domain.geo.GeoReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.annotation.Resource;
import java.util.*;
import java.util.concurrent.TimeUnit;

import static com.hmdp.utils.RedisConstants.*;

/**
 * <p>
 *  服务实现类
 * </p>
 *
 * @author 虎哥
 * @since 2021-12-22
 */
@Service
@Slf4j
public class ShopServiceImpl extends ServiceImpl<ShopMapper, Shop> implements IShopService {


    @Resource
    private StringRedisTemplate stringRedisTemplate;

    @Resource
    private CacheClient cacheClient;
    @Resource
    private RBloomFilter<Long> shopBloomFilter;

    @Value("${hmdp.shop.geo.radius-meters:5000}")
    private double shopGeoRadiusMeters;
    @Override
    public Result queryById(Long id) {
        if (id == null) {
            return Result.fail("店铺id不能为空");
        }
        if (!shopBloomFilter.contains(id)) {
            log.info("布隆过滤器拦截，店铺ID {} 不存在", id);
            return Result.fail("店铺不存在");
        }
        // 解决缓存穿透
        Shop shop = cacheClient
                .queryWithPassThrough(CACHE_SHOP_KEY, id, Shop.class, this::getById, CACHE_SHOP_TTL, TimeUnit.MINUTES);

        // 互斥锁解决缓存击穿
        // Shop shop = cacheClient
        //         .queryWithMutex(CACHE_SHOP_KEY, id, Shop.class, this::getById, CACHE_SHOP_TTL, TimeUnit.MINUTES);

        // 逻辑过期解决缓存击穿
        // Shop shop = cacheClient
        //         .queryWithLogicalExpire(CACHE_SHOP_KEY, id, Shop.class, this::getById, 20L, TimeUnit.SECONDS);

        if (shop == null) {
            return Result.fail("店铺不存在！");
        }
        // 7.返回
        return Result.ok(shop);
    }

    @Override
    @Transactional
    public Result update(Shop shop) {
        Long id = shop.getId();
        if (id == null) {
            return Result.fail("店铺id不能为空");
        }
        Shop oldShop = getById(id);
        if (oldShop == null) {
            return Result.fail("店铺不存在");
        }
        // 1.更新数据库
        boolean updated = updateById(shop);
        if (!updated) {
            return Result.fail("更新店铺失败");
        }
        Shop geoShop = mergeShopGeo(oldShop, shop);
        removeOldShopGeo(oldShop, geoShop);
        syncShopGeo(geoShop);
        // 2.删除缓存
        stringRedisTemplate.delete(CACHE_SHOP_KEY + id);
        return Result.ok();
    }

    @Override
    public Result queryShopByType(Integer typeId, Integer current, Double x, Double y, String name) {
        if (typeId == null) {
            return Result.fail("店铺分类不能为空");
        }
        int page = normalizeCurrent(current);
        // 1.判断是否需要根据坐标查询
        if (x == null || y == null) {
            // 不需要坐标查询，按数据库查询
            Page<Shop> resultPage = appendKeywordCondition(query(), name)
                    .eq("type_id", typeId)
                    .orderByDesc("sold")
                    .page(new Page<>(page, SystemConstants.DEFAULT_PAGE_SIZE));
            // 返回数据
            return Result.ok(resultPage.getRecords());
        }

        if (StrUtil.isNotBlank(name)) {
            return queryShopByTypeFromDbSortedByDistance(typeId, page, x, y, name);
        }

        // 2.计算分页参数
        int from = (page - 1) * SystemConstants.DEFAULT_PAGE_SIZE;
        int end = page * SystemConstants.DEFAULT_PAGE_SIZE;

        // 3.查询redis、按照距离排序、分页。结果：shopId、distance
        String key = SHOP_GEO_KEY + typeId;
        GeoResults<RedisGeoCommands.GeoLocation<String>> results;
        try {
            results = stringRedisTemplate.opsForGeo() // GEOSEARCH key BYLONLAT x y BYRADIUS 10 WITHDISTANCE
                    .search(
                            key,
                            GeoReference.fromCoordinate(x, y),
                            new Distance(shopGeoRadiusMeters),
                            RedisGeoCommands.GeoSearchCommandArgs.newGeoSearchArgs().includeDistance().limit(end)
                    );
        } catch (RuntimeException redisError) {
            log.warn("Redis GEO 查询失败，改用数据库距离排序，typeId={}", typeId, redisError);
            return queryShopByTypeFromDbSortedByDistance(typeId, page, x, y, name);
        }
        // 4.解析出id
        if (results == null || results.getContent().isEmpty()) {
            return queryShopByTypeFromDbSortedByDistance(typeId, page, x, y, name);
        }
        List<GeoResult<RedisGeoCommands.GeoLocation<String>>> list = results.getContent();
        if (list.size() <= from) {
            // 没有下一页了，结束
            return Result.ok(Collections.emptyList());
        }
        // 4.1.截取 from ~ end的部分
        List<Long> ids = new ArrayList<>(list.size());
        Map<String, Distance> distanceMap = new HashMap<>(list.size());
        list.stream().skip(from).forEach(result -> {
            // 4.2.获取店铺id
            String shopIdStr = result.getContent().getName();
            ids.add(Long.valueOf(shopIdStr));
            // 4.3.获取距离
            Distance distance = result.getDistance();
            distanceMap.put(shopIdStr, distance);
        });
        // 5.根据id查询Shop
        String idStr = StrUtil.join(",", ids);
        List<Shop> shops = appendKeywordCondition(query(), name)
                .in("id", ids)
                .last("ORDER BY FIELD(id," + idStr + ")")
                .list();
        for (Shop shop : shops) {
            shop.setDistance(distanceMap.get(shop.getId().toString()).getValue());
        }
        // 6.返回
        return Result.ok(shops);
    }
    /**
     * 新增店铺时，同步添加到布隆过滤器
     */
    @Transactional
    @Override
    public Result saveShop(Shop shop) {
        // 保存到数据库
        save(shop);
        syncShopGeo(shop);

        // 添加到布隆过滤器
        shopBloomFilter.add(shop.getId());
        log.info("新店铺 {} 已添加到布隆过滤器", shop.getId());

        return Result.ok(shop.getId());
    }

    private Result queryShopByTypeFromDb(Integer typeId, Integer current, String name) {
        Page<Shop> page = appendKeywordCondition(query(), name)
                .eq("type_id", typeId)
                .orderByDesc("sold")
                .page(new Page<>(normalizeCurrent(current), SystemConstants.DEFAULT_PAGE_SIZE));
        return Result.ok(page.getRecords());
    }

    private Result queryShopByTypeFromDbSortedByDistance(Integer typeId, Integer current, Double x, Double y, String name) {
        List<Shop> shops = appendKeywordCondition(query(), name)
                .eq("type_id", typeId)
                .list();
        shops.forEach(shop -> shop.setDistance(calculateDistanceMeters(x, y, shop.getX(), shop.getY())));
        shops.removeIf(shop -> shop.getDistance() == null || shop.getDistance() > shopGeoRadiusMeters);
        shops.sort(Comparator.comparing(shop -> shop.getDistance() == null ? Double.MAX_VALUE : shop.getDistance()));
        int page = normalizeCurrent(current);
        int pageSize = SystemConstants.DEFAULT_PAGE_SIZE;
        int from = Math.max((page - 1) * pageSize, 0);
        if (from >= shops.size()) {
            return Result.ok(Collections.emptyList());
        }
        int to = Math.min(from + pageSize, shops.size());
        return Result.ok(shops.subList(from, to));
    }

    private QueryChainWrapper<Shop> appendKeywordCondition(QueryChainWrapper<Shop> query, String name) {
        if (StrUtil.isBlank(name)) {
            return query;
        }
        return query.and(wrapper -> wrapper
                .like("name", name)
                .or().like("area", name)
                .or().like("address", name));
    }

    private void syncShopGeo(Shop shop) {
        if (shop == null || shop.getId() == null || shop.getTypeId() == null || shop.getX() == null || shop.getY() == null) {
            return;
        }
        String key = SHOP_GEO_KEY + shop.getTypeId();
        stringRedisTemplate.opsForGeo().add(key, new Point(shop.getX(), shop.getY()), shop.getId().toString());
    }

    private void removeOldShopGeo(Shop oldShop, Shop newShop) {
        if (oldShop == null || oldShop.getId() == null || oldShop.getTypeId() == null) {
            return;
        }
        if (newShop == null || newShop.getTypeId() == null || Objects.equals(oldShop.getTypeId(), newShop.getTypeId())) {
            return;
        }
        stringRedisTemplate.opsForZSet().remove(SHOP_GEO_KEY + oldShop.getTypeId(), oldShop.getId().toString());
    }

    private Shop mergeShopGeo(Shop oldShop, Shop update) {
        Shop geoShop = new Shop();
        geoShop.setId(oldShop.getId());
        geoShop.setTypeId(update.getTypeId() == null ? oldShop.getTypeId() : update.getTypeId());
        geoShop.setX(update.getX() == null ? oldShop.getX() : update.getX());
        geoShop.setY(update.getY() == null ? oldShop.getY() : update.getY());
        return geoShop;
    }

    private int normalizeCurrent(Integer current) {
        return current == null || current < 1 ? 1 : current;
    }

    private double calculateDistanceMeters(Double fromX, Double fromY, Double toX, Double toY) {
        if (fromX == null || fromY == null || toX == null || toY == null) {
            return Double.MAX_VALUE;
        }
        double earthRadius = 6371000D;
        double dLat = Math.toRadians(toY - fromY);
        double dLon = Math.toRadians(toX - fromX);
        double lat1 = Math.toRadians(fromY);
        double lat2 = Math.toRadians(toY);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return earthRadius * c;
    }
}
