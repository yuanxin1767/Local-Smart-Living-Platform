package com.hmdp.service.impl;

import cn.hutool.core.util.StrUtil;
import com.hmdp.dto.Result;
import com.hmdp.dto.UserDTO;
import com.hmdp.entity.Shop;
import com.hmdp.service.IShopFavoriteService;
import com.hmdp.service.IShopService;
import com.hmdp.utils.SystemConstants;
import com.hmdp.utils.UserHolder;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import jakarta.annotation.Resource;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import static com.hmdp.utils.RedisConstants.SHOP_FAVORITE_KEY;

@Service
public class ShopFavoriteServiceImpl implements IShopFavoriteService {

    @Resource
    private StringRedisTemplate stringRedisTemplate;

    @Resource
    private IShopService shopService;

    @Override
    public Result queryFavoriteIds() {
        Set<String> values = stringRedisTemplate.opsForZSet().reverseRange(favoriteKey(), 0, -1);
        return Result.ok(parseShopIds(values));
    }

    @Override
    public Result queryFavoriteShops(Integer current) {
        int page = current == null || current < 1 ? 1 : current;
        int pageSize = SystemConstants.DEFAULT_PAGE_SIZE;
        int from = (page - 1) * pageSize;
        int to = from + pageSize - 1;
        Set<String> values = stringRedisTemplate.opsForZSet().reverseRange(favoriteKey(), from, to);
        List<Long> ids = parseShopIds(values);
        if (ids.isEmpty()) {
            return Result.ok(Collections.emptyList());
        }

        String idStr = StrUtil.join(",", ids);
        List<Shop> shops = shopService.query()
                .in("id", ids)
                .last("ORDER BY FIELD(id," + idStr + ")")
                .list();
        cleanupMissingFavorites(ids, shops);
        return Result.ok(shops);
    }

    @Override
    public Result updateFavorite(Long shopId, Boolean favorite) {
        if (shopId == null) {
            return Result.fail("店铺id不能为空");
        }
        if (favorite == null) {
            return Result.fail("收藏状态不能为空");
        }

        String key = favoriteKey();
        if (favorite) {
            if (shopService.getById(shopId) == null) {
                return Result.fail("店铺不存在");
            }
            stringRedisTemplate.opsForZSet().add(key, shopId.toString(), System.currentTimeMillis());
        } else {
            stringRedisTemplate.opsForZSet().remove(key, shopId.toString());
        }
        return Result.ok(favorite);
    }

    @Override
    public Result clearFavorites() {
        stringRedisTemplate.delete(favoriteKey());
        return Result.ok();
    }

    private String favoriteKey() {
        UserDTO user = UserHolder.getUser();
        if (user == null || user.getId() == null) {
            throw new IllegalStateException("用户未登录");
        }
        return SHOP_FAVORITE_KEY + user.getId();
    }

    private List<Long> parseShopIds(Set<String> values) {
        if (values == null || values.isEmpty()) {
            return Collections.emptyList();
        }
        return values.stream()
                .map(this::parseLong)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());
    }

    private Long parseLong(String value) {
        try {
            return Long.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private void cleanupMissingFavorites(List<Long> ids, List<Shop> shops) {
        if (shops.size() == ids.size()) {
            return;
        }
        Set<Long> existingIds = shops.stream().map(Shop::getId).collect(Collectors.toSet());
        List<String> missingIds = ids.stream()
                .filter(id -> !existingIds.contains(id))
                .map(String::valueOf)
                .collect(Collectors.toList());
        if (!missingIds.isEmpty()) {
            stringRedisTemplate.opsForZSet().remove(favoriteKey(), missingIds.toArray());
        }
    }
}
