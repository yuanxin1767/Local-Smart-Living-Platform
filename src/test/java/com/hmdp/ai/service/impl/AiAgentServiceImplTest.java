package com.hmdp.ai.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hmdp.ai.agent.loop.AgentLoopExecution;
import com.hmdp.ai.agent.loop.AgentLoopExecutor;
import com.hmdp.ai.agent.loop.AgentLoopResult;
import com.hmdp.ai.agent.loop.AgentLoopStatus;
import com.hmdp.ai.agent.loop.ToolExecutionLog;
import com.hmdp.ai.config.AiAgentProperties;
import com.hmdp.ai.dto.AgentRecommendRequest;
import com.hmdp.ai.dto.AgentRecommendResponse;
import com.hmdp.ai.entity.AiConversation;
import com.hmdp.ai.entity.AiMessage;
import com.hmdp.ai.memory.ConversationMemoryService;
import com.hmdp.ai.rag.indexer.AiVectorIndexService;
import com.hmdp.dto.CreateChatMessageRequest;
import com.hmdp.dto.CreateChatMessageResponse;
import com.hmdp.dto.UserDTO;
import com.hmdp.entity.Shop;
import com.hmdp.event.ChatMessageCreatedEvent;
import com.hmdp.service.ChatSseService;
import com.hmdp.service.IShopService;
import com.hmdp.utils.UserHolder;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AiAgentServiceImplTest {

    @AfterEach
    void tearDown() {
        UserHolder.removeUser();
    }

    @Test
    void createChatMessageShouldPersistUserMessageAndPublishEvent() {
        ConversationMemoryService conversationMemoryService = mock(ConversationMemoryService.class);
        ApplicationEventPublisher publisher = mock(ApplicationEventPublisher.class);
        AiAgentServiceImpl service = new AiAgentServiceImpl(
                conversationMemoryService,
                mock(AgentLoopExecutor.class),
                mock(AiVectorIndexService.class),
                new AiAgentProperties(),
                publisher,
                mock(ChatSseService.class),
                mock(StringRedisTemplate.class),
                mock(IShopService.class),
                new ObjectMapper()
        );

        UserDTO user = new UserDTO();
        user.setId(1L);
        UserHolder.saveUser(user);

        AiConversation conversation = new AiConversation().setId(100L).setUserId(1L);
        AiMessage message = new AiMessage().setId(200L).setConversationId(100L).setContent("你好");
        when(conversationMemoryService.getOrCreateConversation(1L, null, "你好", "MULTI_AGENT"))
                .thenReturn(conversation);
        when(conversationMemoryService.appendUserMessage(100L, "你好")).thenReturn(message);

        CreateChatMessageRequest request = new CreateChatMessageRequest();
        request.setContent("你好");
        request.setX(120.1);
        request.setY(30.2);

        CreateChatMessageResponse response = service.createChatMessage(request);

        assertEquals(100L, response.getConversationId());
        assertEquals(200L, response.getChatMessageId());
        verify(conversationMemoryService).appendUserMessage(100L, "你好");

        ArgumentCaptor<ChatMessageCreatedEvent> captor = ArgumentCaptor.forClass(ChatMessageCreatedEvent.class);
        verify(publisher).publishEvent(captor.capture());
        ChatMessageCreatedEvent event = captor.getValue();
        assertEquals(1L, event.getUserId());
        assertEquals(100L, event.getConversationId());
        assertEquals(200L, event.getChatMessageId());
        assertEquals("你好", event.getContent());
        assertEquals(120.1, event.getX());
        assertEquals(30.2, event.getY());
    }

    @Test
    void recommendShouldExposeShopsReturnedByAgentTools() throws Exception {
        ObjectMapper objectMapper = new ObjectMapper();
        AgentLoopExecutor executor = mock(AgentLoopExecutor.class);
        IShopService shopService = mock(IShopService.class);
        AiAgentServiceImpl service = new AiAgentServiceImpl(
                mock(ConversationMemoryService.class),
                executor,
                mock(AiVectorIndexService.class),
                new AiAgentProperties(),
                mock(ApplicationEventPublisher.class),
                mock(ChatSseService.class),
                mock(StringRedisTemplate.class),
                shopService,
                objectMapper
        );

        AgentLoopExecution execution = new AgentLoopExecution();
        execution.setStatus(AgentLoopStatus.FINISHED);
        execution.setFinalAnswer("为你找到一家附近店铺。");
        AgentLoopResult loopResult = new AgentLoopResult();
        loopResult.setAgentLoopExecution(execution);
        loopResult.setToolLogs(List.of(new ToolExecutionLog(
                "searchNearbyShops",
                objectMapper.readTree("[{\"shopId\":1011,\"name\":\"北京城市烟火小馆\",\"distanceMeters\":680.0}]")
        )));
        when(executor.execute(any())).thenReturn(loopResult);

        Shop shop = new Shop()
                .setId(1011L)
                .setName("北京城市烟火小馆")
                .setArea("朝阳区")
                .setAvgPrice(82L)
                .setScore(47);
        when(shopService.list(any(LambdaQueryWrapper.class))).thenReturn(List.of(shop));

        AgentRecommendRequest request = new AgentRecommendRequest();
        request.setQuery("我的当前位置附近美食推荐");
        request.setX(116.4);
        request.setY(39.9);
        request.setTopK(3);

        AgentRecommendResponse response = service.recommend(request);

        assertEquals(1, response.getItems().size());
        assertEquals(1011L, response.getItems().get(0).getShopId());
        assertEquals("北京城市烟火小馆", response.getItems().get(0).getShopName());
        assertEquals(680.0, response.getItems().get(0).getDistanceMeters());
        assertTrue(response.getSummary().contains("北京城市烟火小馆"));
        assertTrue(response.getSummary().contains("本地演示门店数据"));
        assertTrue(response.getSummary().contains("进入门店详情"));
    }
}
