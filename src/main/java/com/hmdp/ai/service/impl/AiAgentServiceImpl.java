package com.hmdp.ai.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hmdp.ai.agent.loop.AgentLoopExecution;
import com.hmdp.ai.agent.loop.AgentLoopExecutor;
import com.hmdp.ai.agent.loop.AgentLoopRequest;
import com.hmdp.ai.agent.loop.AgentLoopResult;
import com.hmdp.ai.agent.loop.AgentLoopStatus;
import com.hmdp.ai.agent.loop.ToolExecutionLog;
import com.hmdp.ai.agent.scene.AiAgentScene;
import com.hmdp.ai.config.AiAgentProperties;
import com.hmdp.ai.dto.AgentRecommendItem;
import com.hmdp.ai.dto.AgentRecommendRequest;
import com.hmdp.ai.dto.AgentRecommendResponse;
import com.hmdp.ai.dto.ConversationSummaryDTO;
import com.hmdp.ai.dto.IndexRebuildResponse;
import com.hmdp.ai.dto.MessageDTO;
import com.hmdp.ai.dto.ShopCompareRequest;
import com.hmdp.ai.dto.ShopInsightResponse;
import com.hmdp.ai.memory.ConversationMemoryService;
import com.hmdp.ai.rag.indexer.AiVectorIndexService;
import com.hmdp.ai.service.AiAgentService;
import com.hmdp.dto.CreateChatMessageRequest;
import com.hmdp.dto.CreateChatMessageResponse;
import com.hmdp.dto.Result;
import com.hmdp.dto.UserDTO;
import com.hmdp.entity.Shop;
import com.hmdp.event.ChatMessageCreatedEvent;
import com.hmdp.service.ChatSseService;
import com.hmdp.service.IShopService;
import com.hmdp.utils.UserHolder;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static com.hmdp.utils.RedisConstants.SHOP_FAVORITE_KEY;
import static com.hmdp.utils.RedisConstants.SHOP_VISIT_KEY;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiAgentServiceImpl implements AiAgentService {

    private static final int PROFILE_RECOMMEND_LIMIT = 5;
    private static final int DEFAULT_RECOMMEND_LIMIT = 3;
    private static final Set<String> SHOP_RESULT_TOOLS = Set.of(
            "getShopDetail",
            "searchNearbyShops",
            "searchShopsByKeyword",
            "vectorSearchShopProfiles"
    );

    private final ConversationMemoryService conversationMemoryService;

    private final AgentLoopExecutor agentLoopExecutor;

    private final AiVectorIndexService aiVectorIndexService;

    private final AiAgentProperties aiAgentProperties;

    private final ApplicationEventPublisher applicationEventPublisher;

    private final ChatSseService chatSseService;

    private final StringRedisTemplate stringRedisTemplate;

    private final IShopService shopService;

    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public ConversationSummaryDTO createConversation() {
        var conversation = conversationMemoryService.getOrCreateConversation(
                currentUserId(),
                null,
                null,
                AiAgentScene.MULTI_AGENT.name()
        );
        return ConversationSummaryDTO.from(conversation);
    }

    @Override
    @Transactional
    public CreateChatMessageResponse createChatMessage(CreateChatMessageRequest request) {
        Long userId = currentUserId();
        if (request == null || !StringUtils.hasText(request.getContent())) {
            throw new IllegalArgumentException("content 不能为空");
        }

        var conversation = conversationMemoryService.getOrCreateConversation(
                userId,
                request.getConversationId(),
                request.getContent(),
                AiAgentScene.MULTI_AGENT.name()
        );
        var chatMessage = conversationMemoryService.appendUserMessage(conversation.getId(), request.getContent());
        applicationEventPublisher.publishEvent(new ChatMessageCreatedEvent(
                userId,
                conversation.getId(),
                chatMessage.getId(),
                chatMessage.getContent(),
                request.getX(),
                request.getY()
        ));
        return CreateChatMessageResponse.builder()
                .conversationId(conversation.getId())
                .chatMessageId(chatMessage.getId())
                .build();
    }

    @Override
    public SseEmitter streamConversation(Long conversationId) {
        Long userId = currentUserId();
        conversationMemoryService.ensureConversationOwnership(userId, conversationId);
        return chatSseService.connect(userId, conversationId);
    }

    @Override
    public List<ConversationSummaryDTO> listConversations() {
        return conversationMemoryService.listConversations(currentUserId());
    }

    @Override
    public List<MessageDTO> listMessages(Long conversationId) {
        return conversationMemoryService.listMessages(currentUserId(), conversationId);
    }

    @Override
    public AgentRecommendResponse recommend(AgentRecommendRequest request) {
        if (request == null || !StringUtils.hasText(request.getQuery())) {
            throw new IllegalArgumentException("query 不能为空");
        }
        AgentLoopRequest loopRequest = new AgentLoopRequest();
        loopRequest.setPrompt(request.getQuery());
        loopRequest.setX(request.getX());
        loopRequest.setY(request.getY());
        loopRequest.setTopK(request.getTopK());
        AgentLoopResult loopResult = agentLoopExecutor.execute(loopRequest);

        AgentRecommendResponse response = new AgentRecommendResponse();
        response.setScene(AiAgentScene.MULTI_AGENT.name());
        response.setQuery(request.getQuery());
        int recommendLimit = normalizeRecommendLimit(request.getTopK());
        List<Shop> recommendedShops = extractRecommendedShops(loopResult.getToolLogs(), recommendLimit);
        if (recommendedShops.isEmpty()) {
            recommendedShops = selectNearbyFallbackShops(request, recommendLimit);
        }
        response.setSummary(buildGroundedRecommendSummary(recommendedShops));
        response.setItems(recommendedShops.stream()
                .map(shop -> toRecommendItem(shop, buildAgentRecommendReason(shop)))
                .collect(Collectors.toList()));
        if (request.getX() == null || request.getY() == null) {
            response.setMissingInfoNotice("未提供位置，本次推荐未纳入距离因素。");
        } else if (response.getItems().isEmpty()) {
            response.setMissingInfoNotice("当前条件下没有检索到可展示的店铺，请尝试更换分类或扩大范围。");
        }
        return response;
    }

    @Override
    public AgentRecommendResponse profileRecommend(String city) {
        Long userId = currentUserId();
        List<Long> favoriteIds = loadRecentShopIds(SHOP_FAVORITE_KEY + userId, PROFILE_RECOMMEND_LIMIT);
        List<Long> visitIds = loadRecentShopIds(SHOP_VISIT_KEY + userId, PROFILE_RECOMMEND_LIMIT);
        List<Long> contextIds = mergeShopIds(favoriteIds, visitIds);
        List<Shop> contextShops = listShopsByIds(contextIds);
        List<Shop> candidateShops = selectProfileCandidates(contextShops);

        String summary = buildProfileFallback(city, contextShops, candidateShops);
        try {
            AgentLoopRequest loopRequest = new AgentLoopRequest();
            loopRequest.setPrompt(buildProfileAgentPrompt(city, contextShops, candidateShops));
            loopRequest.setTopK(PROFILE_RECOMMEND_LIMIT);
            AgentLoopResult loopResult = agentLoopExecutor.execute(loopRequest);
            String agentReply = buildAgentLoopReply(loopResult.getAgentLoopExecution());
            if (StringUtils.hasText(agentReply) && !agentReply.startsWith("抱歉")) {
                summary = agentReply;
            }
        } catch (Exception ex) {
            log.warn("Profile recommend agent failed, fallback to local summary. userId={}", userId, ex);
        }

        AgentRecommendResponse response = new AgentRecommendResponse();
        response.setScene("PROFILE_AGENT");
        response.setQuery("基于收藏和浏览足迹的个性化推荐");
        response.setSummary(summary);
        response.setItems(candidateShops.stream()
                .map(shop -> toRecommendItem(shop, chooseRecommendReason(shop, contextShops)))
                .collect(Collectors.toList()));
        if (contextShops.isEmpty()) {
            response.setMissingInfoNotice("收藏和浏览足迹还不多，本次主要参考平台热门商家。");
        }
        return response;
    }

    @Override
    public AgentRecommendResponse compareShops(ShopCompareRequest request) {
        List<Long> shopIds = normalizeCompareShopIds(request);
        List<Shop> shops = listShopsByIds(shopIds);
        if (shops.size() < 2) {
            throw new IllegalArgumentException("请至少选择2家存在的店铺进行对比");
        }

        String summary = buildCompareFallback(shops);
        try {
            AgentLoopRequest loopRequest = new AgentLoopRequest();
            loopRequest.setPrompt(buildCompareAgentPrompt(shops));
            loopRequest.setTopK(shops.size());
            AgentLoopResult loopResult = agentLoopExecutor.execute(loopRequest);
            String agentReply = buildAgentLoopReply(loopResult.getAgentLoopExecution());
            if (StringUtils.hasText(agentReply) && !agentReply.startsWith("抱歉")) {
                summary = agentReply;
            }
        } catch (Exception ex) {
            log.warn("Shop compare agent failed, fallback to local summary. shopIds={}", shopIds, ex);
        }

        AgentRecommendResponse response = new AgentRecommendResponse();
        response.setScene("SHOP_COMPARE");
        response.setQuery("AI 店铺对比：" + shops.stream()
                .map(Shop::getName)
                .filter(StringUtils::hasText)
                .collect(Collectors.joining("、")));
        response.setSummary(summary);
        response.setItems(shops.stream()
                .map(shop -> toRecommendItem(shop, buildCompareReason(shop, shops)))
                .collect(Collectors.toList()));
        if (shops.size() < shopIds.size()) {
            response.setMissingInfoNotice("部分店铺不存在或已下架，本次只对比可查询到的店铺。");
        }
        return response;
    }

    @Override
    public ShopInsightResponse analyzeShop(Long shopId) {
        Shop shop = shopService.getById(shopId);
        if (shop == null) {
            throw new IllegalArgumentException("店铺不存在或已下架");
        }
        AgentLoopRequest loopRequest = new AgentLoopRequest();
        loopRequest.setPrompt("请分析店铺ID=" + shopId + " 的真实评价，重点关注招牌菜、环境和服务");
        loopRequest.setShopId(shopId);
        AgentLoopResult loopResult = agentLoopExecutor.execute(loopRequest);

        ShopInsightResponse response = new ShopInsightResponse();
        response.setShopId(shopId);
        response.setShopName(shop.getName());
        response.setSummary(buildAgentLoopReply(loopResult.getAgentLoopExecution()));
        populateReviewSampleInfo(response, loopResult.getToolLogs());
        return response;
    }

    @Override
    public IndexRebuildResponse rebuildAll() {
        return aiVectorIndexService.rebuildAll();
    }

    @Override
    public IndexRebuildResponse rebuildShop(Long shopId) {
        return aiVectorIndexService.rebuildShop(shopId);
    }

    private Long currentUserId() {
        UserDTO user = UserHolder.getUser();
        if (user == null || user.getId() == null) {
            throw new IllegalStateException("当前未登录");
        }
        return user.getId();
    }

    private List<Long> loadRecentShopIds(String key, int limit) {
        if (limit <= 0) {
            return Collections.emptyList();
        }
        Set<String> values = stringRedisTemplate.opsForZSet().reverseRange(key, 0, limit - 1L);
        if (CollectionUtils.isEmpty(values)) {
            return Collections.emptyList();
        }
        List<Long> result = new ArrayList<>();
        for (String value : values) {
            try {
                result.add(Long.valueOf(value));
            } catch (NumberFormatException ex) {
                log.debug("Ignore invalid shop id from redis. key={}, value={}", key, value);
            }
        }
        return result;
    }

    private List<Long> mergeShopIds(List<Long> favoriteIds, List<Long> visitIds) {
        LinkedHashSet<Long> merged = new LinkedHashSet<>();
        merged.addAll(favoriteIds);
        merged.addAll(visitIds);
        return new ArrayList<>(merged);
    }

    private int normalizeRecommendLimit(Integer topK) {
        return topK == null ? DEFAULT_RECOMMEND_LIMIT : Math.max(1, Math.min(topK, 10));
    }

    private List<Shop> extractRecommendedShops(List<ToolExecutionLog> toolLogs, int limit) {
        if (CollectionUtils.isEmpty(toolLogs)) {
            return Collections.emptyList();
        }
        LinkedHashMap<Long, Double> shopHits = new LinkedHashMap<>();
        for (ToolExecutionLog log : toolLogs) {
            if (log == null || !SHOP_RESULT_TOOLS.contains(log.getToolName())) {
                continue;
            }
            collectShopHits(toJsonNode(log.getPayload()), shopHits, limit);
            if (shopHits.size() >= limit) {
                break;
            }
        }
        List<Long> shopIds = shopHits.keySet().stream().limit(limit).toList();
        List<Shop> shops = listShopsByIds(shopIds);
        shops.forEach(shop -> {
            Double distance = shopHits.get(shop.getId());
            if (distance != null) {
                shop.setDistance(distance);
            }
        });
        return shops;
    }

    private JsonNode toJsonNode(Object payload) {
        if (payload == null) {
            return null;
        }
        if (payload instanceof JsonNode jsonNode) {
            return jsonNode;
        }
        try {
            if (payload instanceof String text) {
                return objectMapper.readTree(text);
            }
            return objectMapper.valueToTree(payload);
        } catch (Exception ex) {
            log.debug("Ignore unparsable Agent tool payload: {}", ex.getMessage());
            return null;
        }
    }

    private void collectShopHits(JsonNode node, Map<Long, Double> shopHits, int limit) {
        if (node == null || node.isNull() || shopHits.size() >= limit) {
            return;
        }
        if (node.isArray()) {
            for (JsonNode child : node) {
                collectShopHits(child, shopHits, limit);
                if (shopHits.size() >= limit) {
                    return;
                }
            }
            return;
        }
        if (!node.isObject()) {
            return;
        }
        long shopId = node.path("shopId").asLong(0);
        if (shopId > 0) {
            JsonNode distanceNode = node.get("distanceMeters");
            Double distance = distanceNode != null && distanceNode.isNumber() ? distanceNode.asDouble() : null;
            shopHits.putIfAbsent(shopId, distance);
        }
        for (String container : List.of("data", "result", "items", "records")) {
            if (node.has(container)) {
                collectShopHits(node.get(container), shopHits, limit);
            }
        }
    }

    private List<Shop> selectNearbyFallbackShops(AgentRecommendRequest request, int limit) {
        Integer typeId = inferShopTypeId(request.getQuery());
        Result result = shopService.queryShopByType(
                typeId,
                1,
                request.getX(),
                request.getY(),
                null
        );
        if (result == null || !(result.getData() instanceof List<?> data)) {
            return Collections.emptyList();
        }
        return data.stream()
                .filter(Shop.class::isInstance)
                .map(Shop.class::cast)
                .limit(limit)
                .collect(Collectors.toList());
    }

    private Integer inferShopTypeId(String query) {
        String normalized = safeText(query, "").toLowerCase(Locale.ROOT);
        if (containsAny(normalized, "ktv", "唱歌", "欢唱")) {
            return 2;
        }
        if (containsAny(normalized, "美发", "理发", "发型")) {
            return 3;
        }
        if (containsAny(normalized, "健身", "运动", "瑜伽", "球馆")) {
            return 4;
        }
        if (containsAny(normalized, "按摩", "足疗", "推拿")) {
            return 5;
        }
        if (containsAny(normalized, "spa", "美容", "护理", "香薰")) {
            return 6;
        }
        if (containsAny(normalized, "亲子", "游乐", "遛娃")) {
            return 7;
        }
        if (containsAny(normalized, "酒吧", "精酿", "小酌")) {
            return 8;
        }
        if (containsAny(normalized, "轰趴", "派对", "团建", "桌游")) {
            return 9;
        }
        if (containsAny(normalized, "美甲", "美睫")) {
            return 10;
        }
        return 1;
    }

    private boolean containsAny(String value, String... keywords) {
        for (String keyword : keywords) {
            if (value.contains(keyword)) {
                return true;
            }
        }
        return false;
    }

    private String buildAgentRecommendReason(Shop shop) {
        if (shop.getDistance() != null) {
            return "距当前位置约 " + Math.round(shop.getDistance()) + " 米，"
                    + safeText(shop.getArea(), "可结合地图路线到店") + "。";
        }
        if (StringUtils.hasText(shop.getArea())) {
            return shop.getArea() + "商圈，综合评分与热度较稳定。";
        }
        return safeText(shop.getAddress(), "综合评分与热度较稳定。");
    }

    private String buildGroundedRecommendSummary(List<Shop> shops) {
        if (CollectionUtils.isEmpty(shops)) {
            return "当前平台没有检索到符合条件的店铺，请尝试更换分类、商圈或扩大搜索范围。";
        }
        boolean allDemoShops = shops.stream()
                .allMatch(shop -> shop.getId() != null && shop.getId() >= 1000);
        boolean containsDemoShops = shops.stream()
                .anyMatch(shop -> shop.getId() != null && shop.getId() >= 1000);
        String details = shops.stream()
                .map(shop -> {
                    List<String> facts = new ArrayList<>();
                    if (shop.getDistance() != null) {
                        facts.add("距当前位置约" + Math.round(shop.getDistance()) + "米");
                    }
                    Double rating = normalizeShopRating(shop.getScore());
                    if (rating != null) {
                        facts.add("评分" + rating);
                    }
                    if (shop.getAvgPrice() != null) {
                        facts.add("人均¥" + shop.getAvgPrice());
                    }
                    if (StringUtils.hasText(shop.getOpenHours())) {
                        facts.add("营业时间" + shop.getOpenHours());
                    }
                    return "• " + safeText(shop.getName()) + (facts.isEmpty() ? "" : "：" + String.join("，", facts));
                })
                .collect(Collectors.joining("\n"));
        String dataLabel = allDemoShops
                ? "本地演示门店数据"
                : containsDemoShops ? "当前平台门店数据（其中包含演示门店）" : "当前平台门店数据";
        return "根据" + dataLabel + "，为你找到 " + shops.size() + " 家可选店铺：\n"
                + details
                + "\n可进入门店详情查看位置并打开地图路线。";
    }

    private void populateReviewSampleInfo(ShopInsightResponse response, List<ToolExecutionLog> toolLogs) {
        Integer sampleSize = null;
        String sampleNotice = null;
        if (!CollectionUtils.isEmpty(toolLogs)) {
            for (ToolExecutionLog log : toolLogs) {
                if (log == null) {
                    continue;
                }
                JsonNode payload = toJsonNode(log.getPayload());
                if ("getShopReviewSummary".equals(log.getToolName()) && payload != null && payload.isObject()) {
                    sampleSize = payload.path("sampleCount").asInt(0);
                    sampleNotice = payload.path("sampleSizeNotice").asText("");
                    break;
                }
                if ("getShopReviewTexts".equals(log.getToolName()) && payload != null && payload.isArray()) {
                    sampleSize = payload.size();
                }
            }
        }
        response.setSampleSize(sampleSize == null ? 0 : sampleSize);
        response.setSampleSizeNotice(StringUtils.hasText(sampleNotice)
                ? sampleNotice
                : response.getSampleSize() > 0
                ? "当前基于 " + response.getSampleSize() + " 条探店笔记进行分析。"
                : "本次未读取到可用探店笔记，结论不能视为真实评论统计。");
    }

    private List<Shop> listShopsByIds(List<Long> ids) {
        if (CollectionUtils.isEmpty(ids)) {
            return Collections.emptyList();
        }
        String fieldIds = ids.stream().map(String::valueOf).collect(Collectors.joining(","));
        return shopService.list(new LambdaQueryWrapper<Shop>()
                .in(Shop::getId, ids)
                .last("ORDER BY FIELD(id," + fieldIds + ")"));
    }

    private List<Shop> selectProfileCandidates(List<Shop> contextShops) {
        List<Long> contextIds = contextShops.stream()
                .map(Shop::getId)
                .filter(id -> id != null)
                .collect(Collectors.toList());
        List<Long> preferredTypeIds = contextShops.stream()
                .map(Shop::getTypeId)
                .filter(id -> id != null)
                .distinct()
                .limit(3)
                .collect(Collectors.toList());

        List<Shop> candidates = new ArrayList<>();
        if (!preferredTypeIds.isEmpty()) {
            candidates.addAll(shopService.list(new LambdaQueryWrapper<Shop>()
                    .in(Shop::getTypeId, preferredTypeIds)
                    .notIn(!contextIds.isEmpty(), Shop::getId, contextIds)
                    .orderByDesc(Shop::getScore)
                    .orderByDesc(Shop::getSold)
                    .last("LIMIT " + PROFILE_RECOMMEND_LIMIT)));
        }

        if (candidates.size() < PROFILE_RECOMMEND_LIMIT) {
            List<Long> excludedIds = new ArrayList<>(contextIds);
            excludedIds.addAll(candidates.stream()
                    .map(Shop::getId)
                    .filter(id -> id != null)
                    .collect(Collectors.toList()));
            candidates.addAll(shopService.list(new LambdaQueryWrapper<Shop>()
                    .notIn(!excludedIds.isEmpty(), Shop::getId, excludedIds)
                    .orderByDesc(Shop::getScore)
                    .orderByDesc(Shop::getSold)
                    .last("LIMIT " + (PROFILE_RECOMMEND_LIMIT - candidates.size()))));
        }

        return candidates.stream().limit(PROFILE_RECOMMEND_LIMIT).collect(Collectors.toList());
    }

    private List<Long> normalizeCompareShopIds(ShopCompareRequest request) {
        if (request == null || CollectionUtils.isEmpty(request.getShopIds())) {
            throw new IllegalArgumentException("请选择需要对比的店铺");
        }
        List<Long> ids = request.getShopIds().stream()
                .filter(id -> id != null && id > 0)
                .collect(Collectors.toList());
        LinkedHashSet<Long> uniqueIds = new LinkedHashSet<>(ids);
        List<Long> result = uniqueIds.stream().limit(4).collect(Collectors.toList());
        if (result.size() < 2) {
            throw new IllegalArgumentException("请至少选择2家店铺进行对比");
        }
        return result;
    }

    private AgentRecommendItem toRecommendItem(Shop shop, String reason) {
        AgentRecommendItem item = new AgentRecommendItem();
        item.setShopId(shop.getId());
        item.setShopName(shop.getName());
        item.setArea(shop.getArea());
        item.setAddress(shop.getAddress());
        item.setAvgPrice(shop.getAvgPrice());
        Double rating = normalizeShopRating(shop.getScore());
        item.setRating(rating);
        item.setScore(rating);
        item.setComments(shop.getComments());
        item.setSold(shop.getSold());
        item.setOpenHours(shop.getOpenHours());
        item.setDistanceMeters(shop.getDistance());
        item.setReason(reason);
        return item;
    }

    private Double normalizeShopRating(Integer score) {
        if (score == null) {
            return null;
        }
        return Math.round(score / 10.0 * 10.0) / 10.0;
    }

    private String chooseRecommendReason(Shop shop, List<Shop> contextShops) {
        if (contextShops.isEmpty()) {
            return "平台评分和热度较高，适合作为冷启动推荐。";
        }
        boolean sameType = contextShops.stream()
                .map(Shop::getTypeId)
                .anyMatch(typeId -> typeId != null && typeId.equals(shop.getTypeId()));
        if (sameType) {
            return "与你最近收藏或浏览过的同类店铺相近。";
        }
        boolean sameArea = contextShops.stream()
                .map(Shop::getArea)
                .filter(StringUtils::hasText)
                .anyMatch(area -> area.equals(shop.getArea()));
        if (sameArea) {
            return "与你常看的商圈接近，适合顺路探索。";
        }
        return "综合评分、销量和评论热度表现较稳定。";
    }

    private String buildProfileAgentPrompt(String city, List<Shop> contextShops, List<Shop> candidateShops) {
        return """
                你是 CityAI Hub 的本地生活推荐 Agent。
                当前城市：%s
                用户最近收藏和浏览过的店铺：
                %s
                候选推荐店铺：
                %s
                请基于用户偏好输出 120 字以内中文推荐总结，说明偏好画像、推荐方向，以及建议优先看哪几家。
                不要编造候选列表之外的店铺，不要输出 JSON。
                """.formatted(
                StringUtils.hasText(city) ? city : "未知",
                formatShopLines(contextShops),
                formatShopLines(candidateShops)
        );
    }

    private String buildCompareAgentPrompt(List<Shop> shops) {
        return """
                你是 CityAI Hub 的本地生活店铺对比 Agent。
                当前需要对比的店铺：
                %s
                请输出 150 字以内中文对比建议，覆盖评分、人均、热度、商圈或营业时间差异和最终选择建议。
                只能基于上面的真实字段判断，不要编造不存在的数据，不要输出 JSON。
                """.formatted(formatShopLines(shops));
    }

    private String buildCompareFallback(List<Shop> shops) {
        Shop bestRated = findBestRatedShop(shops);
        Shop bestValue = findBestValueShop(shops);
        Shop hottest = findHottestShop(shops);
        return "综合来看，" + safeText(bestRated.getName()) + "评分更突出，"
                + safeText(bestValue.getName()) + "人均更友好，"
                + safeText(hottest.getName()) + "销量和评论热度更高。"
                + "如果想稳妥选高口碑，优先看评分最高的店；如果更在意预算，就先看人均更低的店。";
    }

    private String buildCompareReason(Shop shop, List<Shop> shops) {
        List<String> reasons = new ArrayList<>();
        if (sameShop(shop, findBestRatedShop(shops))) {
            reasons.add("评分更突出");
        }
        if (sameShop(shop, findBestValueShop(shops))) {
            reasons.add("人均更友好");
        }
        if (sameShop(shop, findHottestShop(shops))) {
            reasons.add("销量和评论热度更高");
        }
        if (reasons.isEmpty()) {
            reasons.add("表现相对均衡");
        }
        return String.join("，", reasons) + "。";
    }

    private Shop findBestRatedShop(List<Shop> shops) {
        return shops.stream()
                .filter(shop -> shop.getScore() != null)
                .max(Comparator.comparing(Shop::getScore))
                .orElse(shops.get(0));
    }

    private Shop findBestValueShop(List<Shop> shops) {
        return shops.stream()
                .filter(shop -> shop.getAvgPrice() != null && shop.getAvgPrice() > 0)
                .min(Comparator.comparing(Shop::getAvgPrice))
                .orElse(shops.get(0));
    }

    private Shop findHottestShop(List<Shop> shops) {
        return shops.stream()
                .max(Comparator.comparingInt(shop -> safeNumber(shop.getSold()) + safeNumber(shop.getComments())))
                .orElse(shops.get(0));
    }

    private boolean sameShop(Shop left, Shop right) {
        return left != null && right != null && left.getId() != null && left.getId().equals(right.getId());
    }

    private int safeNumber(Integer value) {
        return value == null ? 0 : value;
    }

    private String formatShopLines(List<Shop> shops) {
        if (CollectionUtils.isEmpty(shops)) {
            return "暂无";
        }
        return shops.stream()
                .map(shop -> "%s(ID:%s, 商圈:%s, 人均:%s, 评分:%s, 销量:%s)".formatted(
                        safeText(shop.getName()),
                        shop.getId(),
                        safeText(shop.getArea()),
                        shop.getAvgPrice() == null ? "-" : "¥" + shop.getAvgPrice(),
                        normalizeShopRating(shop.getScore()) == null ? "-" : normalizeShopRating(shop.getScore()),
                        shop.getSold() == null ? "-" : shop.getSold()
                ))
                .collect(Collectors.joining("\n"));
    }

    private String buildProfileFallback(String city, List<Shop> contextShops, List<Shop> candidateShops) {
        if (candidateShops.isEmpty()) {
            return "当前店铺数据还不够，建议先导入本地演示数据或浏览几家店铺后再生成个性推荐。";
        }
        String candidateNames = candidateShops.stream()
                .limit(3)
                .map(Shop::getName)
                .filter(StringUtils::hasText)
                .collect(Collectors.joining("、"));
        if (contextShops.isEmpty()) {
            return "你在" + safeText(city, "当前城市") + "的收藏和浏览足迹还不多，我先按平台评分、销量和评论热度推荐"
                    + candidateNames + "，适合先作为探索起点。";
        }
        String contextNames = contextShops.stream()
                .limit(3)
                .map(Shop::getName)
                .filter(StringUtils::hasText)
                .collect(Collectors.joining("、"));
        return "根据你最近关注的" + contextNames + "，我会优先推荐同类型或同商圈里评分更稳的店铺。可以先看"
                + candidateNames + "，再结合距离和营业时间决定去哪一家。";
    }

    private String safeText(String value) {
        return safeText(value, "-");
    }

    private String safeText(String value, String fallback) {
        return StringUtils.hasText(value) ? value : fallback;
    }

    private String buildAgentLoopReply(AgentLoopExecution execution) {
        if (execution == null) {
            return "抱歉，当前多轮推理没有产生可用结果，请稍后重试。";
        }
        if (StringUtils.hasText(execution.getFinalAnswer())) {
            return execution.getFinalAnswer();
        }
        if (execution.getStatus() == AgentLoopStatus.ERROR && StringUtils.hasText(execution.getErrorMessage())) {
            return "抱歉，多轮推理过程中出现错误：" + execution.getErrorMessage();
        }
        return "抱歉，当前多轮推理没有产生可用结果，请稍后重试。";
    }
}
