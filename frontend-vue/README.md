# hm-dianping-vue

基于 `Vue3 + Vite + Element Plus + Axios + Pinia` 的黑马点评前端示例项目。

## 启动

```bash
npm install
npm run dev
```

默认访问地址：

```bash
http://localhost:5173
```

## 说明

- 当前版本默认通过 Vite 代理访问 Spring Boot 后端，代理目标由根目录 `.env.local` 中的 `VITE_API_PROXY_TARGET` 控制
- `src/mock/` 仅保留为城市/静态展示数据、店铺图片与 AI 后端不可用时的本地兜底，不再作为主业务数据源
- 已接通首页、分类页、搜索、搜索历史/热门搜索、商家详情、登录、店铺收藏、浏览足迹、笔记点赞/详情/关注/发布、评论、优惠券、订单、模拟支付、AI 美食助手、AI 个性推荐、AI 店铺对比
- 本地完整体验需要先启动根目录 Docker 依赖和后端服务；也可以直接运行根目录 `scripts/start-local.cmd` 一键启动前后端
