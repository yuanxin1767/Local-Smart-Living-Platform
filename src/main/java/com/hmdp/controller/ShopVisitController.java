package com.hmdp.controller;

import com.hmdp.dto.Result;
import com.hmdp.service.IShopVisitService;
import com.hmdp.utils.SlidingWindowLimit;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.annotation.Resource;

@RestController
@RequestMapping("/shop-visits")
@SlidingWindowLimit(globalLimit = true)
public class ShopVisitController {

    @Resource
    private IShopVisitService shopVisitService;

    @PostMapping("/{id}")
    public Result recordVisit(@PathVariable("id") Long shopId) {
        return shopVisitService.recordVisit(shopId);
    }

    @GetMapping("/list")
    public Result queryVisitedShops(@RequestParam(value = "current", defaultValue = "1") Integer current) {
        return shopVisitService.queryVisitedShops(current);
    }

    @DeleteMapping
    public Result clearVisits() {
        return shopVisitService.clearVisits();
    }
}
