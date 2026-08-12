package com.hmdp.ai.weather;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hmdp.ai.config.AiAgentProperties;
import com.hmdp.ai.dto.WeatherDiningAdviceDTO;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OpenMeteoWeatherClientTest {

    private HttpServer server;

    private OpenMeteoWeatherClient client;

    private final AtomicInteger geocodingCalls = new AtomicInteger();

    @BeforeEach
    void setUp() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/geocoding", exchange -> {
            geocodingCalls.incrementAndGet();
            String query = URLDecoder.decode(exchange.getRequestURI().getRawQuery(), StandardCharsets.UTF_8);
            if (query.contains("广州市天河区") || query.contains("name=天河区")) {
                writeJson(exchange, """
                        {
                          "results": []
                        }
                        """);
                return;
            }
            if (query.contains("name=广州")) {
                writeJson(exchange, """
                        {
                          "results": [
                            {
                              "name": "广州",
                              "latitude": 23.12908,
                              "longitude": 113.26436,
                              "country_code": "CN"
                            }
                          ]
                        }
                        """);
                return;
            }
            writeJson(exchange, """
                    {
                      "results": [
                        {
                          "name": "浦东新区",
                          "latitude": 31.23995,
                          "longitude": 121.50094,
                          "country_code": "CN"
                        }
                      ]
                    }
                    """);
        });
        server.createContext("/forecast", exchange -> writeJson(exchange, """
                {
                  "current": {
                    "time": "2026-07-30T10:15",
                    "temperature_2m": 35.2,
                    "relative_humidity_2m": 56,
                    "apparent_temperature": 39.4,
                    "precipitation": 0.0,
                    "weather_code": 2,
                    "wind_speed_10m": 12.6
                  },
                  "daily": {
                    "time": ["2026-07-30", "2026-07-31"],
                    "weather_code": [95, 61],
                    "temperature_2m_max": [37.0, 34.0],
                    "temperature_2m_min": [28.0, 27.0],
                    "precipitation_probability_max": [72, 80]
                  }
                }
                """));
        server.start();

        AiAgentProperties properties = new AiAgentProperties();
        properties.getWeather().setEnabled(true);
        properties.getWeather().setTimeoutMillis(1000);
        String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
        properties.getWeather().setGeocodingBaseUrl(baseUrl + "/geocoding");
        properties.getWeather().setForecastBaseUrl(baseUrl + "/forecast");
        client = new OpenMeteoWeatherClient(properties, new ObjectMapper());
    }

    @AfterEach
    void tearDown() {
        server.stop(0);
    }

    @Test
    void shouldResolveDistrictAndReturnRealtimeWeather() {
        WeatherDiningAdviceDTO advice = client.query(
                "上海浦东新区",
                "露天火锅",
                null,
                null
        ).orElseThrow();

        assertFalse(advice.isDegraded());
        assertEquals("open-meteo", advice.getSource());
        assertEquals("open-meteo-geocoding", advice.getQueryMethod());
        assertEquals("浦东新区", advice.getCity());
        assertEquals(35.2, advice.getTemperatureC());
        assertEquals(39.4, advice.getApparentTemperatureC());
        assertEquals(56, advice.getRelativeHumidityPercent());
        assertEquals(72, advice.getPrecipitationProbabilityPercent());
        assertTrue(advice.getWeatherSummary().contains("最高降水概率72%"));
        assertTrue(advice.getDiningSuggestion().contains("室内门店"));
        assertFalse(advice.getReminders().isEmpty());
        assertTrue(geocodingCalls.get() >= 1);
    }

    @Test
    void shouldPreferCoordinatesWithoutGeocoding() {
        WeatherDiningAdviceDTO advice = client.query(
                "我的当前位置",
                "咖啡",
                121.55,
                31.22
        ).orElseThrow();

        assertEquals("open-meteo-coordinate", advice.getQueryMethod());
        assertEquals(121.55, advice.getLongitude());
        assertEquals(31.22, advice.getLatitude());
        assertEquals(0, geocodingCalls.get());
    }

    @Test
    void shouldFallbackToParentCityWhenDistrictCannotBeGeocoded() {
        WeatherDiningAdviceDTO advice = client.query(
                "广州市天河区",
                "咖啡",
                null,
                null
        ).orElseThrow();

        assertEquals("open-meteo-geocoding", advice.getQueryMethod());
        assertEquals("广州", advice.getCity());
        assertEquals(113.26436, advice.getLongitude());
        assertEquals(23.12908, advice.getLatitude());
        assertEquals(3, geocodingCalls.get());
    }

    @Test
    void shouldPreferExplicitDistrictOverCurrentCoordinates() {
        WeatherDiningAdviceDTO advice = client.query(
                "上海浦东新区",
                "咖啡",
                116.4074,
                39.9042
        ).orElseThrow();

        assertEquals("open-meteo-geocoding", advice.getQueryMethod());
        assertEquals("浦东新区", advice.getCity());
        assertEquals(121.50094, advice.getLongitude());
        assertTrue(geocodingCalls.get() >= 1);
    }

    private void writeJson(HttpExchange exchange, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(200, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }
}
