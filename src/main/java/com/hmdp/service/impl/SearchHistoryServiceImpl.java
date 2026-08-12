package com.hmdp.service.impl;

import cn.hutool.core.util.StrUtil;
import com.hmdp.dto.Result;
import com.hmdp.dto.UserDTO;
import com.hmdp.service.ISearchHistoryService;
import com.hmdp.utils.UserHolder;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import jakarta.annotation.Resource;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;

import static com.hmdp.utils.RedisConstants.SEARCH_HISTORY_KEY;
import static com.hmdp.utils.RedisConstants.SEARCH_HOT_KEY;

@Service
public class SearchHistoryServiceImpl implements ISearchHistoryService {

    private static final int MAX_KEYWORD_LENGTH = 30;
    private static final long MAX_USER_HISTORY_SIZE = 20L;
    private static final long MAX_HOT_KEYWORD_SIZE = 50L;

    @Resource
    private StringRedisTemplate stringRedisTemplate;

    @Override
    public Result recordKeyword(String keyword) {
        String normalizedKeyword = normalizeKeyword(keyword);
        if (StrUtil.isBlank(normalizedKeyword)) {
            return Result.ok();
        }

        stringRedisTemplate.opsForZSet().incrementScore(SEARCH_HOT_KEY, normalizedKeyword, 1D);
        trimZSet(SEARCH_HOT_KEY, MAX_HOT_KEYWORD_SIZE);

        UserDTO user = UserHolder.getUser();
        if (user != null && user.getId() != null) {
            String key = SEARCH_HISTORY_KEY + user.getId();
            stringRedisTemplate.opsForZSet().add(key, normalizedKeyword, System.currentTimeMillis());
            trimZSet(key, MAX_USER_HISTORY_SIZE);
        }
        return Result.ok();
    }

    @Override
    public Result queryMyHistory() {
        UserDTO user = UserHolder.getUser();
        if (user == null || user.getId() == null) {
            return Result.ok(Collections.emptyList());
        }
        Set<String> values = stringRedisTemplate.opsForZSet().reverseRange(SEARCH_HISTORY_KEY + user.getId(), 0, 9);
        return Result.ok(toList(values));
    }

    @Override
    public Result queryHotKeywords() {
        Set<String> values = stringRedisTemplate.opsForZSet().reverseRange(SEARCH_HOT_KEY, 0, 9);
        return Result.ok(toList(values));
    }

    @Override
    public Result clearMyHistory() {
        UserDTO user = UserHolder.getUser();
        if (user != null && user.getId() != null) {
            stringRedisTemplate.delete(SEARCH_HISTORY_KEY + user.getId());
        }
        return Result.ok();
    }

    private String normalizeKeyword(String keyword) {
        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        if (normalizedKeyword.length() > MAX_KEYWORD_LENGTH) {
            normalizedKeyword = normalizedKeyword.substring(0, MAX_KEYWORD_LENGTH);
        }
        return normalizedKeyword;
    }

    private void trimZSet(String key, long maxSize) {
        Long size = stringRedisTemplate.opsForZSet().zCard(key);
        if (size != null && size > maxSize) {
            stringRedisTemplate.opsForZSet().removeRange(key, 0, size - maxSize - 1);
        }
    }

    private List<String> toList(Set<String> values) {
        if (values == null || values.isEmpty()) {
            return Collections.emptyList();
        }
        return new ArrayList<>(values);
    }
}
