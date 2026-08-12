package com.hmdp.service;

import com.hmdp.dto.Result;

public interface IShopVisitService {

    Result recordVisit(Long shopId);

    Result queryVisitedShops(Integer current);

    Result clearVisits();
}
