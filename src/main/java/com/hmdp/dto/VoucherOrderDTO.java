package com.hmdp.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class VoucherOrderDTO {

    private Long orderId;

    private Long voucherId;

    private Long shopId;

    private String shopName;

    private String voucherTitle;

    private Integer voucherType;

    private Long payValue;

    private Long actualValue;

    private Integer payType;

    private Integer status;

    private LocalDateTime createdTime;

    private LocalDateTime updateTime;

    private LocalDateTime payTime;
}
