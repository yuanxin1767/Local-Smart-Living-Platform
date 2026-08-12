package com.hmdp.controller;


import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.conditions.query.QueryChainWrapper;
import com.hmdp.dto.Result;
import com.hmdp.entity.Shop;
import com.hmdp.service.IShopService;
import com.hmdp.utils.SlidingWindowLimit;
import com.hmdp.utils.SystemConstants;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import jakarta.annotation.Resource;
import java.util.Comparator;
import java.util.List;

/**
 * <p>
 * 前端控制器
 * </p>
 *
 * @author 虎哥
 */
@Slf4j
@RestController
@RequestMapping("/shop")
@SlidingWindowLimit(globalLimit = true)
public class ShopController {

    @Resource
    public IShopService shopService;

    @Value("${hmdp.shop.geo.radius-meters:5000}")
    private double shopGeoRadiusMeters;

    /**
     * 根据id查询商铺信息
     * @param id 商铺id
     * @return 商铺详情数据
     */
    @GetMapping("/{id}")
    public Result queryShopById(@PathVariable("id") Long id) {
        return shopService.queryById(id);
    }

    /**
     * 新增商铺信息
     * @param shop 商铺数据
     * @return 商铺id
     */
    @PostMapping
    public Result saveShop(@RequestBody Shop shop) {
        return shopService.saveShop(shop);
    }

    /**
     * 更新商铺信息
     * @param shop 商铺数据
     * @return 无
     */
    @PutMapping
    public Result updateShop(@RequestBody Shop shop) {
        // 写入数据库
        return shopService.update(shop);
    }

    /**
     * 根据商铺类型分页查询商铺信息
     * @param typeId 商铺类型
     * @param current 页码
     * @return 商铺列表
     */
    @GetMapping("/of/type")
    public Result queryShopByType(
            @RequestParam("typeId") Integer typeId,
            @RequestParam(value = "current", defaultValue = "1") Integer current,
            @RequestParam(value = "x", required = false) Double x,
            @RequestParam(value = "y", required = false) Double y,
            @RequestParam(value = "name", required = false) String name
    ) {
        log.info("根据商铺类型分页查询商铺信息，type:{},name:{},x:{},y:{},当前页数：{},", typeId, name, x, y, current);
       return shopService.queryShopByType(typeId, current, x, y, name);
    }

    /**
     * 根据商铺名称关键字分页查询商铺信息
     * @param name 商铺名称关键字
     * @param current 页码
     * @return 商铺列表
     */
    @GetMapping("/of/name")
    public Result queryShopByName(
            @RequestParam(value = "name", required = false) String name,
            @RequestParam(value = "current", defaultValue = "1") Integer current,
            @RequestParam(value = "x", required = false) Double x,
            @RequestParam(value = "y", required = false) Double y
    ) {
        log.info("根据关键字分页查询商铺信息，name:{},x:{},y:{}", name, x, y);
        QueryChainWrapper<Shop> query = appendKeywordCondition(shopService.query(), name);
        if (x == null || y == null) {
            Page<Shop> page = query
                    .orderByDesc("sold")
                    .page(new Page<>(current, SystemConstants.MAX_PAGE_SIZE));
            return Result.ok(page.getRecords());
        }

        List<Shop> shops = query.list();
        shops.forEach(shop -> shop.setDistance(calculateDistanceMeters(x, y, shop.getX(), shop.getY())));
        shops.removeIf(shop -> shop.getDistance() == null || shop.getDistance() > shopGeoRadiusMeters);
        shops.sort(Comparator.comparing(Shop::getDistance));
        int pageSize = SystemConstants.MAX_PAGE_SIZE;
        int from = Math.max((current - 1) * pageSize, 0);
        if (from >= shops.size()) {
            return Result.ok(List.of());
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
