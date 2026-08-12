package com.hmdp.ai.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class ShopCompareRequest {

    private List<Long> shopIds = new ArrayList<>();
}
