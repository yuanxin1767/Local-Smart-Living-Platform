package com.hmdp.component;

import com.hmdp.entity.Shop;
import com.hmdp.service.IShopService;
import com.hmdp.utils.RedisConstants;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.geo.Point;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.Resource;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@Slf4j
public class ShopGeoInitializer implements ApplicationRunner {

    @Resource
    private IShopService shopService;

    @Resource
    private StringRedisTemplate stringRedisTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try {
            List<Shop> shops = shopService.list().stream()
                    .filter(shop -> shop.getId() != null && shop.getTypeId() != null && shop.getX() != null && shop.getY() != null)
                    .toList();
            Map<Long, List<Shop>> shopsByType = shops.stream().collect(Collectors.groupingBy(Shop::getTypeId));
            for (Map.Entry<Long, List<Shop>> entry : shopsByType.entrySet()) {
                String key = RedisConstants.SHOP_GEO_KEY + entry.getKey();
                stringRedisTemplate.delete(key);
                for (Shop shop : entry.getValue()) {
                    stringRedisTemplate.opsForGeo().add(key, new Point(shop.getX(), shop.getY()), shop.getId().toString());
                }
            }
            log.info("店铺 GEO 坐标预热完成，共同步 {} 家店铺、{} 个分类", shops.size(), shopsByType.size());
        } catch (Exception e) {
            log.warn("店铺 GEO 坐标预热失败，分类附近查询将回退到数据库分页：{}", e.getMessage(), e);
        }
    }
}
