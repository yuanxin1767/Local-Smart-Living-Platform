package com.hmdp.ai.weather;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hmdp.ai.config.AiAgentProperties;
import com.hmdp.ai.dto.WeatherDiningAdviceDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class OpenMeteoWeatherClient {

    private static final List<String> COMMON_CITY_PREFIXES = List.of(
            "北京市", "北京", "上海市", "上海", "天津市", "天津", "重庆市", "重庆",
            "广州市", "广州", "深圳市", "深圳", "杭州市", "杭州"
    );

    private final AiAgentProperties aiAgentProperties;

    private final ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder().build();

    public Optional<WeatherDiningAdviceDTO> query(String locationName,
                                                   String diningScene,
                                                   Double longitude,
                                                   Double latitude) {
        AiAgentProperties.Weather properties = aiAgentProperties.getWeather();
        if (properties == null || !properties.isEnabled()) {
            return Optional.empty();
        }

        ResolvedLocation location = hasValidCoordinates(longitude, latitude) && isCurrentLocationQuery(locationName)
                ? new ResolvedLocation(resolveCoordinateLabel(locationName), longitude, latitude, true)
                : resolveLocation(locationName, properties);
        if (location == null) {
            return Optional.empty();
        }

        JsonNode forecast = requestJson(buildForecastUrl(properties, location));
        return Optional.of(toAdvice(location, diningScene, forecast));
    }

    private ResolvedLocation resolveLocation(String locationName, AiAgentProperties.Weather properties) {
        for (String candidate : buildLocationCandidates(locationName)) {
            String query = "name=" + encode(candidate)
                    + "&count=5&language=zh&format=json&countryCode=CN";
            JsonNode root = requestJson(appendQuery(properties.getGeocodingBaseUrl(), query));
            JsonNode results = root.path("results");
            if (!results.isArray() || results.isEmpty()) {
                continue;
            }
            JsonNode result = results.get(0);
            Double longitude = numberValue(result, "longitude");
            Double latitude = numberValue(result, "latitude");
            if (!hasValidCoordinates(longitude, latitude)) {
                continue;
            }
            String resolvedName = textValue(result, "name");
            return new ResolvedLocation(
                    StringUtils.hasText(resolvedName) ? resolvedName : candidate,
                    longitude,
                    latitude,
                    false
            );
        }
        return null;
    }

    private List<String> buildLocationCandidates(String locationName) {
        if (!StringUtils.hasText(locationName)) {
            return List.of();
        }
        String normalized = locationName.trim()
                .replace("中国", "")
                .replace("今天", "")
                .replace("今日", "")
                .replace("实时", "")
                .replace("天气", "")
                .trim();
        if (!StringUtils.hasText(normalized) || "当前位置".equals(normalized) || "我的当前位置".equals(normalized)) {
            return List.of();
        }

        Set<String> candidates = new LinkedHashSet<>();
        candidates.add(normalized);
        for (String prefix : COMMON_CITY_PREFIXES) {
            if (normalized.startsWith(prefix) && normalized.length() > prefix.length()) {
                String district = normalized.substring(prefix.length());
                if (district.startsWith("市") && district.length() > 1) {
                    district = district.substring(1);
                }
                candidates.add(district);
                candidates.add(prefix.endsWith("市")
                        ? prefix.substring(0, prefix.length() - 1)
                        : prefix);
                break;
            }
        }
        addSuffixAfterMarker(candidates, normalized, "自治区");
        addSuffixAfterMarker(candidates, normalized, "自治州");
        addSuffixAfterMarker(candidates, normalized, "地区");
        addSuffixAfterMarker(candidates, normalized, "省");
        addSuffixAfterMarker(candidates, normalized, "市");
        return new ArrayList<>(candidates);
    }

    private void addSuffixAfterMarker(Set<String> candidates, String locationName, String marker) {
        int searchFrom = 0;
        while (searchFrom < locationName.length()) {
            int markerIndex = locationName.indexOf(marker, searchFrom);
            if (markerIndex < 0) {
                return;
            }
            int suffixStart = markerIndex + marker.length();
            if (suffixStart < locationName.length()) {
                candidates.add(locationName.substring(suffixStart));
            }
            searchFrom = suffixStart;
        }
    }

    private String buildForecastUrl(AiAgentProperties.Weather properties, ResolvedLocation location) {
        String query = "latitude=" + location.latitude()
                + "&longitude=" + location.longitude()
                + "&current=temperature_2m%2Crelative_humidity_2m%2Capparent_temperature%2Cprecipitation%2Cweather_code%2Cwind_speed_10m"
                + "&daily=weather_code%2Ctemperature_2m_max%2Ctemperature_2m_min%2Cprecipitation_probability_max"
                + "&timezone=auto&forecast_days=2";
        return appendQuery(properties.getForecastBaseUrl(), query);
    }

    private JsonNode requestJson(String url) {
        if (!StringUtils.hasText(url)) {
            throw new IllegalStateException("天气服务地址未配置");
        }
        int timeoutMillis = Math.max(aiAgentProperties.getWeather().getTimeoutMillis(), 500);
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofMillis(timeoutMillis))
                .header("Accept", "application/json")
                .header("User-Agent", "CityAIHub/1.0")
                .GET()
                .build();
        try {
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
            );
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("天气服务响应状态=" + response.statusCode());
            }
            JsonNode root = objectMapper.readTree(response.body());
            if (root == null || root.path("error").asBoolean(false)) {
                throw new IllegalStateException("天气服务返回了无效结果");
            }
            return root;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("天气查询被中断", e);
        } catch (Exception e) {
            throw new IllegalStateException("天气查询失败：" + e.getMessage(), e);
        }
    }

    private WeatherDiningAdviceDTO toAdvice(ResolvedLocation location,
                                             String diningScene,
                                             JsonNode forecast) {
        JsonNode current = forecast.path("current");
        JsonNode daily = forecast.path("daily");
        Double temperature = numberValue(current, "temperature_2m");
        Double apparentTemperature = numberValue(current, "apparent_temperature");
        Integer humidity = integerValue(current, "relative_humidity_2m");
        Double precipitation = numberValue(current, "precipitation");
        Double windSpeed = numberValue(current, "wind_speed_10m");
        Integer weatherCode = integerValue(current, "weather_code");
        if (temperature == null || weatherCode == null) {
            throw new IllegalStateException("天气服务缺少当前温度或天气状态");
        }

        Double maxTemperature = firstNumber(daily, "temperature_2m_max");
        Double minTemperature = firstNumber(daily, "temperature_2m_min");
        Integer precipitationProbability = firstInteger(daily, "precipitation_probability_max");
        String adviceDate = firstText(daily, "time");

        WeatherDiningAdviceDTO dto = new WeatherDiningAdviceDTO();
        dto.setCity(location.name());
        dto.setLongitude(location.longitude());
        dto.setLatitude(location.latitude());
        dto.setTemperatureC(temperature);
        dto.setApparentTemperatureC(apparentTemperature);
        dto.setRelativeHumidityPercent(humidity);
        dto.setPrecipitationMm(precipitation);
        dto.setWindSpeedKmh(windSpeed);
        dto.setWeatherCode(weatherCode);
        dto.setDailyMaxTemperatureC(maxTemperature);
        dto.setDailyMinTemperatureC(minTemperature);
        dto.setPrecipitationProbabilityPercent(precipitationProbability);
        dto.setObservationTime(textValue(current, "time"));
        dto.setAdviceDate(StringUtils.hasText(adviceDate) ? adviceDate : LocalDate.now().toString());
        dto.setQueryMethod(location.coordinateBased() ? "open-meteo-coordinate" : "open-meteo-geocoding");
        dto.setSource("open-meteo");
        dto.setDegraded(false);
        dto.setWeatherSummary(buildWeatherSummary(dto));
        dto.setDiningSuggestion(buildDiningSuggestion(dto, diningScene));
        dto.setSuitableCategories(buildSuitableCategories(dto));
        dto.setReminders(buildReminders(dto));
        return dto;
    }

    private String buildWeatherSummary(WeatherDiningAdviceDTO dto) {
        List<String> parts = new ArrayList<>();
        parts.add(dto.getCity() + "当前" + weatherCodeLabel(dto.getWeatherCode()));
        parts.add(format(dto.getTemperatureC()) + "℃");
        if (dto.getApparentTemperatureC() != null) {
            parts.add("体感" + format(dto.getApparentTemperatureC()) + "℃");
        }
        if (dto.getRelativeHumidityPercent() != null) {
            parts.add("湿度" + dto.getRelativeHumidityPercent() + "%");
        }
        if (dto.getWindSpeedKmh() != null) {
            parts.add("风速" + format(dto.getWindSpeedKmh()) + "km/h");
        }
        StringBuilder summary = new StringBuilder(String.join("，", parts));
        if (dto.getDailyMinTemperatureC() != null && dto.getDailyMaxTemperatureC() != null) {
            summary.append("；今日").append(format(dto.getDailyMinTemperatureC()))
                    .append("-").append(format(dto.getDailyMaxTemperatureC())).append("℃");
        }
        if (dto.getPrecipitationProbabilityPercent() != null) {
            summary.append("，最高降水概率").append(dto.getPrecipitationProbabilityPercent()).append("%");
        }
        summary.append("。");
        return summary.toString();
    }

    private String buildDiningSuggestion(WeatherDiningAdviceDTO dto, String diningScene) {
        boolean wet = isWetWeather(dto.getWeatherCode())
                || valueOrZero(dto.getPrecipitationMm()) > 0.1
                || valueOrZero(dto.getPrecipitationProbabilityPercent()) >= 50;
        boolean hot = valueOrZero(dto.getApparentTemperatureC(), dto.getTemperatureC()) >= 30;
        boolean cold = valueOrZero(dto.getApparentTemperatureC(), dto.getTemperatureC()) <= 10;
        boolean windy = valueOrZero(dto.getWindSpeedKmh()) >= 25;
        String scene = StringUtils.hasText(diningScene) ? diningScene.toLowerCase(Locale.ROOT) : "";

        if (wet) {
            return "存在明显降水可能，优先选择商场内或靠近地铁的室内门店，出发时带伞，并给路程和排队多留一点时间。";
        }
        if ((scene.contains("露天") || scene.contains("户外")) && windy) {
            return "当前风力对露天用餐不太友好，建议改选室内座位，或者先向门店确认遮挡和防风条件。";
        }
        if (hot) {
            return "体感偏热，优先选择空调稳定的室内门店，火锅和烧烤更适合晚餐时段，同时注意补水。";
        }
        if (cold) {
            return "体感偏冷，适合火锅、热汤和炖菜，优先选择室内门店并减少室外等位时间。";
        }
        if (scene.contains("露天") || scene.contains("户外")) {
            return "当前温度和降水条件适合考虑露天座位，仍建议出发前确认临近降雨和门店是否开放户外区。";
        }
        return "当前天气对外出用餐影响不大，可按口味选择门店；高峰期仍建议提前确认排队和停车情况。";
    }

    private List<String> buildSuitableCategories(WeatherDiningAdviceDTO dto) {
        boolean wet = isWetWeather(dto.getWeatherCode())
                || valueOrZero(dto.getPrecipitationProbabilityPercent()) >= 50;
        double apparent = valueOrZero(dto.getApparentTemperatureC(), dto.getTemperatureC());
        if (wet || apparent <= 10) {
            return List.of("火锅", "热汤", "炖菜", "室内咖啡");
        }
        if (apparent >= 30) {
            return List.of("轻食", "茶饮", "甜品", "空调餐厅");
        }
        return List.of("本地菜", "咖啡", "烧烤", "露天餐厅");
    }

    private List<String> buildReminders(WeatherDiningAdviceDTO dto) {
        List<String> reminders = new ArrayList<>();
        if (valueOrZero(dto.getPrecipitationProbabilityPercent()) >= 40) {
            reminders.add("建议携带雨具，并优先选择交通换乘少的门店。");
        }
        if (valueOrZero(dto.getApparentTemperatureC(), dto.getTemperatureC()) >= 30) {
            reminders.add("注意防晒补水，尽量避开正午长时间步行。");
        }
        if (valueOrZero(dto.getWindSpeedKmh()) >= 25) {
            reminders.add("风力较大，露天座位和骑行出行需谨慎。");
        }
        reminders.add("天气数据来源 Open-Meteo，临近出发时可再次查询最新变化。");
        return reminders;
    }

    private String weatherCodeLabel(Integer code) {
        if (code == null) {
            return "天气状态未知";
        }
        if (code == 0) {
            return "晴";
        }
        if (code >= 1 && code <= 3) {
            return code == 3 ? "阴" : "多云";
        }
        if (code == 45 || code == 48) {
            return "有雾";
        }
        if (code >= 51 && code <= 57) {
            return "有毛毛雨";
        }
        if (code >= 61 && code <= 67) {
            return "有雨";
        }
        if (code >= 71 && code <= 77) {
            return "有雪";
        }
        if (code >= 80 && code <= 82) {
            return "有阵雨";
        }
        if (code == 85 || code == 86) {
            return "有阵雪";
        }
        if (code >= 95) {
            return "有雷暴";
        }
        return "天气状态代码" + code;
    }

    private boolean isWetWeather(Integer code) {
        return code != null && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95);
    }

    private Double firstNumber(JsonNode parent, String field) {
        JsonNode array = parent.path(field);
        return array.isArray() && !array.isEmpty() && array.get(0).isNumber() ? array.get(0).asDouble() : null;
    }

    private Integer firstInteger(JsonNode parent, String field) {
        JsonNode array = parent.path(field);
        return array.isArray() && !array.isEmpty() && array.get(0).isNumber() ? array.get(0).asInt() : null;
    }

    private String firstText(JsonNode parent, String field) {
        JsonNode array = parent.path(field);
        return array.isArray() && !array.isEmpty() ? array.get(0).asText(null) : null;
    }

    private Double numberValue(JsonNode parent, String field) {
        JsonNode value = parent.path(field);
        return value.isNumber() ? value.asDouble() : null;
    }

    private Integer integerValue(JsonNode parent, String field) {
        JsonNode value = parent.path(field);
        return value.isNumber() ? value.asInt() : null;
    }

    private String textValue(JsonNode parent, String field) {
        JsonNode value = parent.path(field);
        return value.isTextual() ? value.asText() : null;
    }

    private boolean hasValidCoordinates(Double longitude, Double latitude) {
        return longitude != null && latitude != null
                && Double.isFinite(longitude) && Double.isFinite(latitude)
                && longitude >= -180 && longitude <= 180
                && latitude >= -90 && latitude <= 90;
    }

    private String resolveCoordinateLabel(String locationName) {
        if (!StringUtils.hasText(locationName)
                || "当前城市".equals(locationName.trim())
                || "当前位置".equals(locationName.trim())) {
            return "我的当前位置";
        }
        return locationName.trim();
    }

    private boolean isCurrentLocationQuery(String locationName) {
        if (!StringUtils.hasText(locationName)) {
            return true;
        }
        String normalized = locationName.trim();
        return "当前城市".equals(normalized)
                || "当前位置".equals(normalized)
                || "我的当前位置".equals(normalized)
                || "我这里".equals(normalized)
                || "附近".equals(normalized);
    }

    private String appendQuery(String baseUrl, String query) {
        return baseUrl + (baseUrl.contains("?") ? "&" : "?") + query;
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private String format(Double value) {
        return String.format(Locale.ROOT, "%.1f", value);
    }

    private double valueOrZero(Number value) {
        return value == null ? 0 : value.doubleValue();
    }

    private double valueOrZero(Number preferred, Number fallback) {
        return preferred != null ? preferred.doubleValue() : valueOrZero(fallback);
    }

    private record ResolvedLocation(String name,
                                    Double longitude,
                                    Double latitude,
                                    boolean coordinateBased) {
    }
}
