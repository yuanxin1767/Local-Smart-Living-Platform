package com.hmdp.service;

import com.hmdp.dto.Result;

public interface IShopFavoriteService {

    Result queryFavoriteIds();

    Result queryFavoriteShops(Integer current);

    Result updateFavorite(Long shopId, Boolean favorite);

    Result clearFavorites();
}
