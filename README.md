# CityAI Hub

## 核心能力

- Vue3 前端完整接入本地生活业务，提供首页、分类页、店铺详情、个人中心和 AI 助手页面。
- 手机验证码登录，后端通过 Redis 保存验证码和登录态，并使用拦截器完成 Token 刷新与接口鉴权。
- 商户浏览链路：支持分类查询、名称/商圈/地址搜索、店铺详情、优惠券列表、店铺笔记和附近商户查询。
- Redis GEO 附近检索：应用启动时预热店铺坐标，用户携带经纬度查询时优先返回附近店铺。
- 内容社区：支持探店笔记发布、图片上传、热榜、点赞、评论、关注、共同关注和关注流。
- 用户行为沉淀：支持店铺收藏、浏览足迹、搜索历史、热门搜索词和签到统计。
- 优惠券交易：支持普通券下单、秒杀券抢购、我的订单、订单取消、支付状态查询和模拟支付回调。
- 秒杀防超卖：Redis + Lua 完成库存预扣减和一人一单校验，RocketMQ 异步创建订单，数据库条件扣减兜底。
- 超时关单：RocketMQ 延迟消息驱动未支付订单自动关闭，并回滚库存。
- 并发状态保护：支付回调和系统关单通过 Redis 分布式锁与订单状态校验避免重复更新。
- 缓存治理：结合 Cache Aside、空值缓存、布隆过滤器、互斥锁和逻辑过期策略，降低穿透、击穿和热点失效风险。
- 滑动窗口限流：基于注解 + AOP + Redis ZSet + Lua 实现接口级限流，支持全局维度和用户维度。
- Spring AI Agent：支持多轮会话、手动 Think-Execute 工具调用循环、任务终止控制和异常兜底。
- SSE 流式输出：AI 助手通过 `SseEmitter` 推送状态、增量文本和完成事件，前端可展示打字机式输出。
- Milvus RAG：构建平台知识库、店铺画像、探店评论三类向量索引，并保留关键词 fallback 检索。
- 本地生活工具调用：Agent 可调用店铺搜索、评论摘要、路线建议、天气用餐建议等工具；外部 MCP 未启用时提供本地降级。

## 技术栈

```text
语言：Java 17
后端框架：Spring Boot 3.2.4，Spring Web，Spring WebFlux，Spring AOP
ORM：MyBatis-Plus
数据库：MySQL 8
缓存与分布式组件：Redis，Redisson，Lua 脚本，Redis GEO，Redis ZSet，BloomFilter
消息队列：RocketMQ 5.3.2，rocketmq-spring-boot-starter
AI 接入：Spring AI 1.0.3，OpenAI-compatible API，DashScope / 百炼兼容接口
RAG：Milvus，Spring AI VectorStore，向量检索，关键词 fallback，业务知识分层索引
流式输出：Server-Sent Events，SseEmitter
前端：Vue 3，Vite，Vue Router，Pinia，Element Plus，Axios
工程化：Maven，Docker Compose，PowerShell 启动脚本
```

说明：当前项目默认优先连接真实 MySQL、Redis、RocketMQ 和 Milvus。AI 对话依赖 OpenAI-compatible 模型服务；Milvus 或 Embedding 服务不可用时，本地启动脚本会将 RAG 向量检索降级为空向量库，保证店铺、内容、优惠券、订单和支付等核心业务仍可运行。

## 目录结构

```text
CityAIHub-master/
├── src/main/java/com/hmdp/
│   ├── ai/                       # AI Agent、RAG、会话记忆、工具调用、天气/路线能力
│   │   ├── agent/loop/            # 手动 Think-Execute Agent 循环
│   │   ├── agent/prompt/          # Agent Prompt 组装
│   │   ├── component/             # 向量索引启动初始化
│   │   ├── controller/            # AI 助手接口
│   │   ├── entity/mapper/         # AI 会话与消息持久化
│   │   ├── mcp/                   # 本地生活 MCP 调用与降级服务
│   │   ├── memory/                # 会话记忆与上下文窗口
│   │   ├── rag/indexer/           # Milvus 向量索引构建
│   │   ├── rag/retriever/         # 向量检索与关键词 fallback
│   │   ├── service/               # AI 推荐、分析、对比、流式会话
│   │   └── tool/                  # Spring AI Tool 工具集合
│   ├── component/                 # BloomFilter、Redis GEO 等启动预热
│   ├── config/                    # Web、Redis、RocketMQ、布隆过滤器、异常处理配置
│   ├── controller/                # 用户、商户、笔记、关注、订单、支付等 REST 接口
│   ├── mq/                        # 秒杀下单、超时关单消费者
│   ├── service/                   # 核心业务服务
│   └── utils/                     # 登录上下文、Redis 常量、滑动窗口限流等工具
├── src/main/resources/
│   ├── db/                        # MySQL 初始化脚本 hmdp.sql / ai-agent.sql
│   ├── mapper/                    # MyBatis XML
│   ├── static/                    # 后端静态资源构建产物
│   └── application.yaml           # 后端主配置
├── frontend-vue/                  # Vue3 前端
├── docker/                        # RocketMQ broker 配置和 topic 初始化脚本
├── scripts/                       # 一键启动、依赖启动、前后端启动、数据同步脚本
├── uploads/                       # 本地上传图片目录
├── docker-compose.yml             # MySQL、Redis、RocketMQ、Milvus 本地依赖
├── .env.example                   # 本地配置示例
└── README_LOCAL.md                # 本地运行补充说明
```

## Agent loop

AI 助手不是简单调用一次大模型，而是将用户问题放入一个受控的工具调用循环。模型负责判断下一步需要什么信息，代码负责注册工具、执行工具、限制步数、记录结果并最终输出答案。

```text
用户消息
-> 创建/恢复 AI 会话
-> 写入用户消息并发布 ChatMessageCreatedEvent
-> 读取最近窗口上下文
-> ManualToolAgentLoopExecutor
-> Spring AI ChatClient 思考下一步
-> AgentLoopToolRegistry 执行工具
-> 工具结果回填到下一轮上下文
-> terminate 工具或达到终止条件
-> 写入助手消息
-> SSE 推送 status / delta / done
```

Agent 可调用的主要工具：

- `getShopDetail`：获取单个店铺详情。
- `searchNearbyShops`：按分类和坐标搜索附近店铺。
- `searchShopsByKeyword`：按名称、商圈和地址搜索店铺。
- `searchKnowledgeBase`：检索平台知识库。
- `vectorSearchShopProfiles`：检索店铺画像向量索引。
- `vectorSearchBlogs`：检索探店评论向量索引。
- `vectorSearchBlogsByShop`：在指定店铺下检索相关探店评论。
- `getShopReviewTexts`：获取店铺高赞探店笔记原文样本。
- `getShopReviewSummary`：生成店铺评论摘要和样本量提示。
- `getRouteAdvice`：获取路线距离、交通方式和到店建议，MCP 不可用时本地估算。
- `getWeatherDiningAdvice`：查询天气并生成用餐建议，远程天气不可用时本地降级。
- `terminate`：当信息足够时结束当前 Agent 任务并给出最终回复。

## RAG 与向量索引

项目将本地生活数据拆成三类索引，而不是全部塞进一个向量集合：

```text
knowledge_vector      # 平台规则、会员、退款、秒杀、优惠券等知识片段
shop_profile_vector   # 店铺名称、分类、商圈、地址、评分、人均、营业时间等画像
blog_review_vector    # 探店笔记标题、正文、店铺名和评论语义信息
```

检索策略：

- 平台知识库：向量召回 + 关键词 fallback，两路结果去重后排序。
- 店铺推荐：优先使用店铺画像向量检索，结合真实店铺字段生成推荐卡片。
- 店铺分析：结合店铺详情、评论摘要和探店笔记样本生成结论。
- 店铺对比：对多个店铺分别拉取画像和评价数据，再输出适合人群与选择建议。

索引重建接口：

```text
POST /ai/agent/index/rebuild/all
POST /ai/agent/index/rebuild/shop/{shopId}
```

相关配置：

```properties
SPRING_AI_MILVUS_HOST=localhost
SPRING_AI_MILVUS_PORT=19530
SPRING_AI_MILVUS_DATABASE_NAME=default
SPRING_AI_MILVUS_EMBEDDING_DIMENSION=1024
SPRING_AI_MILVUS_INITIALIZE_SCHEMA=true

AI_AGENT_BOOTSTRAP_ENABLED=false
AI_AGENT_BOOTSTRAP_FAIL_FAST=false
AI_AGENT_RAG_MILVUS_ENABLED=true
AI_AGENT_RAG_TOP_K=5
AI_AGENT_RAG_SIMILARITY_THRESHOLD=0.65
AI_AGENT_RAG_KNOWLEDGE_SIMILARITY_THRESHOLD=0.35
```

如果 Milvus 未启动，`scripts/run-backend-local.ps1` 会自动设置：

```properties
AI_AGENT_RAG_MILVUS_ENABLED=false
SPRING_AI_VECTORSTORE_TYPE=none
AI_AGENT_BOOTSTRAP_ENABLED=false
```

此时 AI 的向量检索不可用，但核心业务接口仍可正常启动。Milvus 恢复后，需要重启后端才能重新接入真实向量库。

## 缓存、限流与异步队列

### 缓存治理

项目中店铺、优惠券等高频接口使用多种缓存策略组合：

- Cache Aside：查询时先读缓存，未命中再查库并写回缓存。
- 空值缓存：不存在的数据短期写入空值，降低重复穿透。
- Redisson BloomFilter：启动时预热店铺 ID 和优惠券 ID，提前拦截明显非法 ID。
- 互斥锁：缓存重建时避免大量线程同时回源数据库。
- 逻辑过期：热点数据过期后先返回旧值，后台异步重建缓存。

### 滑动窗口限流

限流入口是 `@SlidingWindowLimit` 注解，核心逻辑位于 `SlidingWindowLimitAspect`。每个请求会写入 Redis ZSet，Lua 脚本负责清理窗口外请求、统计窗口内数量并原子判断是否放行。

```text
请求进入接口
-> AOP 读取 @SlidingWindowLimit
-> 生成全局或用户维度限流 Key
-> Redis Lua 原子执行滑动窗口判断
-> 超限抛出 RateLimitExceededException
-> WebExceptionAdvice 统一返回限流提示
```

### RocketMQ 队列

项目使用两个主要 Topic：

```text
seckill-order-topic:create     # 秒杀成功后的异步订单创建
order-timeout-topic:close      # 订单 15 分钟未支付后的自动关单
```

秒杀链路：

```text
用户抢券
-> Redis Lua 校验库存和一人一单
-> 预扣 Redis 库存
-> 发送 RocketMQ 下单消息
-> 消费者异步落库
-> 数据库条件扣减库存兜底
-> 发送延迟关单消息
```

支付/关单冲突处理：

```text
支付回调 与 延迟关单 可能并发到达
-> 按订单 ID 加 Redis 分布式锁
-> 查询订单当前状态
-> 只允许待支付订单进入支付成功或超时关闭
-> 保证订单状态最终一致
```

## MySQL、Redis、RocketMQ、Milvus 配置

系统默认读取 `.env.local`。首次运行先复制示例：

```powershell
Copy-Item .env.example .env.local
```

核心配置示例：

```env
SERVER_PORT=8083
LOCAL_AUTH_EXPOSE_CODE=true

MYSQL_URL=jdbc:mysql://localhost:3306/hm-dianping?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
MYSQL_USERNAME=root
MYSQL_PASSWORD=123456

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DATABASE=0

ROCKETMQ_NAME_SERVER=localhost:9876
ROCKETMQ_PRODUCER_GROUP=hmdp-producer-group

VITE_API_PROXY_TARGET=http://localhost:8083
```

如果使用本机 MySQL，需要导入：

```text
src/main/resources/db/hmdp.sql
src/main/resources/db/ai-agent.sql
```

如果使用 Docker MySQL，`docker-compose.yml` 会在首次创建容器时自动导入上述 SQL，并额外导入本地演示数据脚本：

```text
scripts/seed-local-demo-data.sql
```

## Docker Compose 一键启动

仓库提供 `docker-compose.yml` 和本地启动脚本。默认会启动：

- `mysql`：MySQL 8，宿主机端口 `3306`。
- `redis`：Redis 7，宿主机端口 `6379`。
- `rocketmq-namesrv`：RocketMQ NameServer，宿主机端口 `9876`。
- `rocketmq-broker`：RocketMQ Broker，宿主机端口 `10909`、`10911`、`10912`。
- `rocketmq-init`：初始化秒杀订单和超时关单 Topic。
- `milvus-etcd`：Milvus 元数据依赖。
- `milvus-minio`：Milvus 对象存储依赖，宿主机端口 `9000`、`9001`。
- `milvus-standalone`：Milvus standalone，宿主机端口 `19530`、`9091`。


## 项目说明

CityAI Hub 用于实践本地生活业务系统、AI Agent/RAG、秒杀高并发、缓存治理、消息队列异步化、支付状态机和前后端联调。项目中的支付为模拟支付，不会产生真实交易；路线和天气能力默认具备本地降级逻辑，外部 MCP 服务需按需配置后启用。
