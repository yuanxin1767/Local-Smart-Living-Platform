package com.hmdp.ai.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class WeatherDiningAdviceDTO {

    private String city;

    private String weatherSummary;

    private String diningSuggestion;

    private Double longitude;

    private Double latitude;

    private Double temperatureC;

    private Double apparentTemperatureC;

    private Integer relativeHumidityPercent;

    private Double precipitationMm;

    private Double windSpeedKmh;

    private Integer weatherCode;

    private Double dailyMaxTemperatureC;

    private Double dailyMinTemperatureC;

    private Integer precipitationProbabilityPercent;

    private String observationTime;

    private String adviceDate;

    private String queryMethod;

    private List<String> suitableCategories = new ArrayList<>();

    private List<String> reminders = new ArrayList<>();

    private boolean degraded;

    private String source;
}
