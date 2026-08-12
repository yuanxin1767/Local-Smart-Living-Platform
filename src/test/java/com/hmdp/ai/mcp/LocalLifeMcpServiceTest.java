package com.hmdp.ai.mcp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hmdp.ai.config.AiAgentProperties;
import com.hmdp.ai.dto.RouteAdviceDTO;
import com.hmdp.ai.dto.WeatherDiningAdviceDTO;
import com.hmdp.ai.weather.OpenMeteoWeatherClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LocalLifeMcpServiceTest {

    private LocalLifeMcpService service;

    @BeforeEach
    void setUp() {
        AiAgentProperties properties = new AiAgentProperties();
        properties.getWeather().setEnabled(false);
        ObjectMapper objectMapper = new ObjectMapper();
        service = new LocalLifeMcpService(
                properties,
                objectMapper,
                new OpenMeteoWeatherClient(properties, objectMapper)
        );
    }

    @Test
    void routeAdviceShouldReturnAmapUrlsWhenMcpDisabled() {
        RouteAdviceDTO advice = service.routeAdvice(
                "测试火锅店",
                "北京市朝阳区测试路 1 号",
                116.397,
                39.908,
                116.407,
                39.918
        );

        assertTrue(advice.isDegraded());
        assertEquals("local-fallback", advice.getSource());
        assertEquals("测试火锅店", advice.getDestinationName());
        assertNotNull(advice.getDistanceMeters());
        assertTrue(advice.getDistanceMeters() > 0);
        assertTrue(advice.getMapSearchUrl().startsWith("https://ditu.amap.com/search?query="));
        assertTrue(advice.getNavigationUrl().startsWith("https://ditu.amap.com/dir?type=car&policy=2&"));
        assertTrue(advice.getNavigationUrl().contains("to%5Blnglat%5D=116.407,39.918"));
        assertTrue(advice.getNavigationUrl().contains("innersrc=uriapi"));
        assertFalse(advice.getNavigationUrl().contains("from%5Blnglat%5D=116.397,39.908"));
        assertTrue(advice.getSuggestions().stream().anyMatch(item -> item.contains("高德地图")));
    }

    @Test
    void generatedShopRouteShouldKeepWgs84Coordinates() {
        RouteAdviceDTO advice = service.routeAdvice(
                "北京城市烟火小馆",
                "北京市朝阳区街区美食中心A座",
                116.397,
                39.908,
                116.4084,
                39.9052,
                1011L
        );

        assertTrue(advice.getNavigationUrl().contains("from%5Blnglat%5D="));
        assertTrue(advice.getNavigationUrl().contains("to%5Blnglat%5D="));
        assertFalse(advice.getNavigationUrl().contains("from%5Blnglat%5D=116.397,39.908"));
        assertFalse(advice.getNavigationUrl().contains("to%5Blnglat%5D=116.4084,39.9052"));
    }

    @Test
    void routeAdviceShouldFallBackToAmapSearchWithoutCoordinates() {
        RouteAdviceDTO advice = service.routeAdvice(
                "测试咖啡馆",
                "北京市海淀区测试路 2 号",
                null,
                null,
                null,
                null
        );

        assertTrue(advice.isDegraded());
        assertEquals("local-fallback", advice.getSource());
        assertEquals("到店建议", advice.getTravelMode());
        assertTrue(advice.getNavigationUrl().startsWith("https://ditu.amap.com/search?query="));
        assertFalse(advice.getMapSearchUrl().isBlank());
    }

    @Test
    void weatherAdviceShouldReturnStructuredFallbackWhenMcpDisabled() {
        WeatherDiningAdviceDTO advice = service.weatherAdvice("北京", "露天火锅");

        assertTrue(advice.isDegraded());
        assertEquals("local-fallback", advice.getSource());
        assertEquals("北京", advice.getCity());
        assertEquals(LocalDate.now().toString(), advice.getAdviceDate());
        assertEquals("local-seasonal-fallback", advice.getQueryMethod());
        assertFalse(advice.getWeatherSummary().isBlank());
        assertFalse(advice.getDiningSuggestion().isBlank());
        assertFalse(advice.getSuitableCategories().isEmpty());
        assertFalse(advice.getReminders().isEmpty());
    }
}
