package com.hmdp.service;

import com.hmdp.dto.Result;

public interface ISearchHistoryService {

    Result recordKeyword(String keyword);

    Result queryMyHistory();

    Result queryHotKeywords();

    Result clearMyHistory();
}
