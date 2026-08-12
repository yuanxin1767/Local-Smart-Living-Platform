package com.hmdp.controller;

import com.hmdp.dto.Result;
import com.hmdp.service.ISearchHistoryService;
import com.hmdp.utils.SlidingWindowLimit;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.annotation.Resource;

@RestController
@RequestMapping("/search-history")
@SlidingWindowLimit(globalLimit = true)
public class SearchHistoryController {

    @Resource
    private ISearchHistoryService searchHistoryService;

    @PostMapping("/record")
    public Result recordKeyword(@RequestParam("keyword") String keyword) {
        return searchHistoryService.recordKeyword(keyword);
    }

    @GetMapping("/mine")
    public Result queryMyHistory() {
        return searchHistoryService.queryMyHistory();
    }

    @GetMapping("/hot")
    public Result queryHotKeywords() {
        return searchHistoryService.queryHotKeywords();
    }

    @DeleteMapping("/mine")
    public Result clearMyHistory() {
        return searchHistoryService.clearMyHistory();
    }
}
