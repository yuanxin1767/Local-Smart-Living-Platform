# Local Run Guide

This project is a Spring Boot backend plus a Vue/Vite frontend. Full functionality also depends on MySQL, Redis, RocketMQ, Milvus, and an OpenAI-compatible model service.

## 1. Required runtimes

- JDK 17 or newer. The project targets Java 17.
- Maven 3.9 or newer.
- Node.js 18 or 20 is recommended for the frontend. Newer Node versions may work, but Vite 4 is safest on LTS versions.
- MySQL 8.x.
- Redis 6.x or newer.
- RocketMQ 4/5 if you want seckill order creation and timeout closing.
- Milvus if you want AI vector search and index rebuild.

On Windows PowerShell, prefer `mvn.cmd` and `npm.cmd` if `mvn` or `npm` is blocked by script execution policy.

If npm cannot write to `C:\Users\<you>\AppData\Local\npm-cache` in a restricted workspace, use a project-local cache:

```powershell
npm.cmd install --cache .npm-cache
```

## 2. Database setup

Create the database and import both SQL files:

```sql
CREATE DATABASE IF NOT EXISTS `hm-dianping` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then import:

```bash
mysql -u root -p hm-dianping < src/main/resources/db/hmdp.sql
mysql -u root -p hm-dianping < src/main/resources/db/ai-agent.sql
```

## 3. Environment variables

For the easiest local workflow, edit `.env.local` once. This file is ignored by Git and is loaded by the helper scripts under `scripts/`.

The most common setting to change is:

```env
MYSQL_PASSWORD=your-local-mysql-password
LOCAL_AUTH_EXPOSE_CODE=true
```

`LOCAL_AUTH_EXPOSE_CODE=true` is for local demos only. It makes `/user/code` return the generated SMS code so the Vue login dialog can auto-fill it. Keep it `false` outside local development.

You can also keep using `.env.example` as a checklist. Spring Boot does not auto-load `.env` by default, so either use the helper scripts or set variables in your shell/IDE run configuration.

PowerShell example:

```powershell
$env:MYSQL_PASSWORD="replace-with-a-strong-local-password"
$env:LOCAL_AUTH_EXPOSE_CODE="true"
$env:REDIS_HOST="localhost"
$env:ROCKETMQ_NAME_SERVER="localhost:9876"
$env:SPRING_AI_OPENAI_API_KEY="your-api-key"
$env:AI_AGENT_MODEL_PROXY_HOST="127.0.0.1"
$env:AI_AGENT_MODEL_PROXY_PORT="7890"
$env:AI_AGENT_BOOTSTRAP_ENABLED="false"
$env:HMDP_IMAGE_UPLOAD_DIR="uploads/imgs"
```

Only set `AI_AGENT_MODEL_PROXY_HOST` and `AI_AGENT_MODEL_PROXY_PORT` when your model provider needs a local HTTP proxy. Leave them empty/`0` for direct connections.

Keep `AI_AGENT_BOOTSTRAP_ENABLED=false` for the first startup unless Milvus and the embedding model are ready.

## 4. Backend startup

Start Redis before the backend. The application creates Redisson bloom-filter beans during startup, so Redis is not optional for a normal backend boot.

Easiest local startup:

```powershell
.\scripts\run-backend-local.ps1
```

The script loads `.env.local`, creates the local upload directory, checks MySQL/Redis ports, and then starts Spring Boot.

Compile backend main code:

```powershell
mvn.cmd -Dmaven.test.skip=true compile
```

Start backend:

```powershell
mvn.cmd -Dmaven.test.skip=true spring-boot:run
```

Default backend URL:

```text
http://localhost:8083
```

## 5. Frontend startup

Easiest local frontend startup:

```powershell
.\scripts\run-frontend-local.ps1
```

The script loads `.env.local`, installs dependencies if `node_modules` is missing, and starts Vite.

Manual startup:

```powershell
cd frontend-vue
npm.cmd install --cache .npm-cache
npm.cmd run dev
```

Default frontend URL:

```text
http://localhost:5173
```

If the backend port changes:

```powershell
$env:VITE_API_PROXY_TARGET="http://localhost:8084"
npm.cmd run dev
```

Production build:

```powershell
npm.cmd run build
```

The npm scripts call small Node wrappers under `frontend-vue/scripts/` to avoid a Vite 4 + esbuild config-loading issue seen on restricted Windows directories.

## 6. Quick service startup examples

Docker one-command startup for local services:

```powershell
.\scripts\docker-up-local.ps1
```

This starts MySQL, Redis, RocketMQ, and Milvus using `docker-compose.yml`. It reads `.env.local`, so the MySQL and Redis passwords should match the values used by the backend.

For a fresh MySQL volume, Compose imports:

```text
src/main/resources/db/hmdp.sql
src/main/resources/db/ai-agent.sql
```

If the MySQL container was created before a SQL seed change, Docker will not re-import those files automatically. Either re-import the SQL manually, or insert the new seed rows into the running database.

To sync the local demo seckill voucher into an existing MySQL/Redis container:

```powershell
.\scripts\sync-local-demo-data.ps1
```

Stop local service containers:

```powershell
.\scripts\docker-down-local.ps1
```

Redis only:

```powershell
docker run --name cityai-redis -p 6379:6379 -d redis:7
```

MySQL example:

```powershell
docker run --name cityai-mysql -e MYSQL_ROOT_PASSWORD=replace-with-a-strong-local-password -e MYSQL_DATABASE=hm-dianping -p 3306:3306 -d mysql:8.0 --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci
```

RocketMQ and Milvus are included in this repository's Compose stack. Seckill order creation requires RocketMQ NameServer, Broker, and the topic init container to be healthy. AI vector retrieval requires Milvus standalone on port `19530`; keep `AI_AGENT_BOOTSTRAP_ENABLED=false` until the OpenAI-compatible API key and Milvus are both ready.

## 7. External service impact

- MySQL missing: most backend APIs cannot read or write business data.
- Redis missing: backend startup fails because Redisson bloom-filter beans need a Redis connection.
- RocketMQ missing: seckill async order creation and delayed order closing will not work.
- Milvus missing: AI vector retrieval and index rebuild will not work. Keep bootstrap disabled for basic startup.
- API key missing or fake: AI chat, embedding, and streaming final answers will fail when invoked.
- `LOCAL_AUTH_EXPOSE_CODE=false`: login still works, but you must read the mock SMS code from backend logs.

## 8. Common local issues

- `npm.ps1 cannot be loaded`: use `npm.cmd`.
- `mvn` prints `Access is denied`: use `mvn.cmd`.
- PowerShell treats Maven `-D...` flags awkwardly sometimes: quote them, for example `mvn.cmd "-Dmaven.test.skip=true" compile`.
- Port conflict on 8083 or 5173: set `SERVER_PORT` or Vite `server.port`.
- Redis connection refused: start Redis before backend startup.
- RocketMQ name server unavailable: start RocketMQ before testing seckill flows.
- Milvus unavailable: keep `AI_AGENT_BOOTSTRAP_ENABLED=false` until Milvus is ready.
