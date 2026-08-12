package com.hmdp.ai.weather;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hmdp.ai.config.AiAgentProperties;
import com.hmdp.ai.dto.WeatherDiningAdviceDTO;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@Tag("manual")
class OpenMeteoWeatherLiveTest {

    @Test
    void shouldQueryRealtimeDistrictWeather() {
        AiAgentProperties properties = new AiAgentProperties();
        properties.getWeather().setTimeoutMillis(10000);
        OpenMeteoWeatherClient client = new OpenMeteoWeatherClient(properties, new ObjectMapper());

        WeatherDiningAdviceDTO advice = client.query(
                "上海浦东新区",
                "露天用餐",
                null,
                null
        ).orElseThrow();

        assertFalse(advice.isDegraded());
        assertEquals("open-meteo", advice.getSource());
        assertEquals("浦东新区", advice.getCity());
        assertNotNull(advice.getTemperatureC());
        assertNotNull(advice.getPrecipitationProbabilityPercent());
    }
}
