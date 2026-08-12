package com.hmdp.controller;

import com.hmdp.dto.Result;
import com.hmdp.service.IShopFavoriteService;
import com.hmdp.utils.SlidingWindowLimit;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.annotation.Resource;

@RestController
@RequestMapping("/shop-favorites")
@SlidingWindowLimit(globalLimit = true)
public class ShopFavoriteController {

    @Resource
    private IShopFavoriteService shopFavoriteService;

    @GetMapping("/ids")
    public Result queryFavoriteIds() {
        return shopFavoriteService.queryFavoriteIds();
    }

    @GetMapping("/list")
    public Result queryFavoriteShops(@RequestParam(value = "current", defaultValue = "1") Integer current) {
        return shopFavoriteService.queryFavoriteShops(current);
    }

    @PutMapping("/{id}/{favorite}")
    public Result updateFavorite(@PathVariable("id") Long shopId, @PathVariable("favorite") Boolean favorite) {
        return shopFavoriteService.updateFavorite(shopId, favorite);
    }

    @DeleteMapping
    public Result clearFavorites() {
        return shopFavoriteService.clearFavorites();
    }
}
