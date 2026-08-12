const baseUrl = process.env.API_BASE_URL || "http://localhost:8083";
const phone = process.env.SMOKE_PHONE || "13686869696";
const shopId = Number(process.env.SMOKE_SHOP_ID || 5);
const compareShopId = Number(process.env.SMOKE_COMPARE_SHOP_ID || 1);
const normalVoucherId = Number(process.env.SMOKE_NORMAL_VOUCHER_ID || 1);
const seckillVoucherId = Number(process.env.SMOKE_SECKILL_VOUCHER_ID || 2);
const keyword = "\u6d77\u5e95\u635e";
const city = "\u676d\u5dde";

const state = {
  token: null,
  userId: null,
  firstBlogId: null,
  createdBlogId: null,
  uploadName: null,
};

const results = [];

function nowMs() {
  return Math.round(performance.now());
}

function truncate(value, max = 180) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (!text) {
    return "";
  }
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

function record(status, name, detail, ms = 0) {
  results.push({ status, name, ms, detail: truncate(detail) });
}

function skip(name, reason) {
  record("SKIP", name, reason, 0);
}

async function run(name, fn, options = {}) {
  const started = nowMs();
  try {
    const detail = await fn();
    record("PASS", name, detail ?? "ok", nowMs() - started);
  } catch (error) {
    const status = options.warn ? "WARN" : "FAIL";
    record(status, name, error?.message || String(error), nowMs() - started);
  }
}

async function request(method, path, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 20000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers = { ...(options.headers || {}) };
  if (options.auth) {
    if (!state.token) {
      throw new Error("auth token is not available");
    }
    headers.authorization = state.token;
  }
  const init = { method, headers, signal: controller.signal };
  if (options.json !== undefined) {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(options.json);
  }
  if (options.form !== undefined) {
    init.body = options.form;
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, init);
    const contentType = response.headers.get("content-type") || "";
    const text = await response.text();
    let body = null;
    if (text && contentType.includes("application/json")) {
      body = JSON.parse(text);
    }
    return {
      status: response.status,
      ok: response.ok,
      contentType,
      text,
      body,
    };
  } finally {
    clearTimeout(timer);
  }
}

function assertHttpOk(response) {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${truncate(response.text)}`);
  }
}

function assertResultOk(response) {
  assertHttpOk(response);
  if (!response.body || response.body.success !== true) {
    throw new Error(`business failure: ${truncate(response.body || response.text)}`);
  }
  return response.body.data;
}

function assertResultShape(response) {
  assertHttpOk(response);
  if (!response.body || typeof response.body.success !== "boolean") {
    throw new Error(`unexpected result body: ${truncate(response.body || response.text)}`);
  }
  return response.body;
}

function assertArray(value, label) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} is not an array`);
  }
  return value;
}

function assertObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} is not an object`);
  }
  return value;
}

function encodeQuery(params) {
  return new URLSearchParams(params).toString();
}

async function resultRequest(name, method, path, options = {}) {
  const response = await request(method, path, options);
  const data = assertResultOk(response);
  return data;
}

async function rawJsonRequest(method, path, options = {}) {
  const response = await request(method, path, options);
  assertHttpOk(response);
  if (!response.body) {
    throw new Error(`expected JSON response, got ${truncate(response.text)}`);
  }
  return response.body;
}

async function buyNormalOrder(label) {
  const orderId = await resultRequest(label, "POST", `/voucher-order/buy/${normalVoucherId}`, { auth: true });
  if (!orderId) {
    throw new Error("order id was not returned");
  }
  return orderId;
}

async function pollOrderStatus(orderId, expected, timeoutMs = 6000) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  while (Date.now() < deadline) {
    const value = await resultRequest("payment status", "GET", `/payment/status/${orderId}`, { auth: true });
    lastValue = value;
    if (value === expected) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`status did not become ${expected}; last=${lastValue}`);
}

async function pollOrderStatusIn(orderId, expectedValues, timeoutMs = 10000) {
  const expected = new Set(expectedValues);
  const deadline = Date.now() + timeoutMs;
  let lastValue;
  while (Date.now() < deadline) {
    const value = await resultRequest("payment status", "GET", `/payment/status/${orderId}`, { auth: true });
    lastValue = value;
    if (expected.has(value)) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`status did not become one of ${[...expected].join(",")}; last=${lastValue}`);
}

await run("health static index", async () => {
  const response = await request("GET", "/", { timeoutMs: 10000 });
  assertHttpOk(response);
  if (!response.text.includes("<!DOCTYPE html") && !response.text.includes("<div id=\"app\">")) {
    throw new Error("index html did not look like the Vue entry");
  }
  return "index served";
});

await run("user send code", async () => {
  const code = await resultRequest("code", "POST", `/user/code?${encodeQuery({ phone })}`);
  if (!/^\d{6}$/.test(String(code))) {
    throw new Error("local exposed code was not returned");
  }
  state.loginCode = code;
  return "verification code returned";
});

await run("user login", async () => {
  const token = await resultRequest("login", "POST", "/user/login", {
    json: { phone, code: state.loginCode },
  });
  if (!token || typeof token !== "string") {
    throw new Error("token was not returned");
  }
  state.token = token;
  return "token acquired";
});

await run("user me", async () => {
  const me = await resultRequest("me", "GET", "/user/me", { auth: true });
  assertObject(me, "me");
  state.userId = Number(me.id);
  if (!state.userId) {
    throw new Error("user id missing");
  }
  return `user ${state.userId}`;
});

await run("user detail endpoints", async () => {
  await resultRequest("user public", "GET", `/user/${state.userId}`, { auth: true });
  await resultRequest("user info", "GET", `/user/info/${state.userId}`, { auth: true });
  return "public and profile info ok";
});

await run("user sign and count", async () => {
  await resultRequest("sign", "POST", "/user/sign", { auth: true });
  const count = await resultRequest("sign count", "GET", "/user/sign/count", { auth: true });
  if (typeof count !== "number") {
    throw new Error(`unexpected sign count: ${count}`);
  }
  return `sign count ${count}`;
});

await run("shop type list", async () => {
  const types = await resultRequest("shop types", "GET", "/shop-type/list");
  assertArray(types, "shop types");
  if (types.length === 0) {
    throw new Error("no shop types returned");
  }
  return `${types.length} types`;
});

await run("shop detail", async () => {
  const shop = await resultRequest("shop", "GET", `/shop/${shopId}`);
  assertObject(shop, "shop");
  if (Number(shop.id) !== shopId) {
    throw new Error("unexpected shop id");
  }
  state.shop = shop;
  return shop.name;
});

await run("shop list by type", async () => {
  const shops = await resultRequest("shop type", "GET", "/shop/of/type?typeId=1&current=1");
  assertArray(shops, "shops");
  if (shops.length === 0) {
    throw new Error("no shops returned");
  }
  return `${shops.length} shops`;
});

await run("shop geo list by type", async () => {
  const shops = await resultRequest("shop geo", "GET", "/shop/of/type?typeId=1&current=1&x=120.15&y=30.31");
  assertArray(shops, "geo shops");
  return `${shops.length} shops`;
});

await run("shop search by name", async () => {
  const shops = await resultRequest("shop search", "GET", `/shop/of/name?${encodeQuery({ name: keyword, current: 1, x: 120.15, y: 30.31 })}`);
  assertArray(shops, "searched shops");
  if (!shops.some((shop) => String(shop.name || "").includes(keyword))) {
    throw new Error("expected keyword shop was not found");
  }
  return `${shops.length} matched`;
});

await run("shop update same payload", async () => {
  const updatePayload = {
    id: state.shop.id,
    name: state.shop.name,
    typeId: state.shop.typeId,
    images: state.shop.images,
    area: state.shop.area,
    address: state.shop.address,
    x: state.shop.x,
    y: state.shop.y,
    avgPrice: state.shop.avgPrice,
    sold: state.shop.sold,
    comments: state.shop.comments,
    score: state.shop.score,
    openHours: state.shop.openHours,
  };
  await resultRequest("shop update", "PUT", "/shop", { json: updatePayload });
  return "updated with identical data";
});

skip("shop create", "not executed because POST /shop has no matching delete endpoint and would permanently add demo data");

await run("voucher list", async () => {
  const vouchers = await resultRequest("vouchers", "GET", "/voucher/list/1");
  assertArray(vouchers, "vouchers");
  if (!vouchers.some((voucher) => Number(voucher.id) === normalVoucherId)) {
    throw new Error(`normal voucher ${normalVoucherId} not found`);
  }
  return `${vouchers.length} vouchers`;
});

skip("voucher create", "not executed because POST /voucher has no matching delete endpoint");
skip("seckill voucher create", "not executed because POST /voucher/seckill has no matching delete endpoint");

await run("blog hot list", async () => {
  const blogs = await resultRequest("hot blogs", "GET", "/blog/hot?current=1", { auth: true });
  assertArray(blogs, "blogs");
  if (blogs.length === 0) {
    throw new Error("no hot blogs returned");
  }
  state.firstBlogId = Number(blogs[0].id);
  return `first blog ${state.firstBlogId}`;
});

await run("blog detail/list variants", async () => {
  await resultRequest("blog detail", "GET", `/blog/${state.firstBlogId}`, { auth: true });
  await resultRequest("blog of shop", "GET", `/blog/of/shop?shopId=${shopId}&current=1`, { auth: true });
  await resultRequest("blog likes", "GET", `/blog/likes/${state.firstBlogId}`, { auth: true });
  await resultRequest("blog of user", "GET", `/blog/of/user?id=${state.userId}&current=1`, { auth: true });
  await resultRequest("blog of follow", "GET", `/blog/of/follow?lastId=${Date.now()}&offset=0`, { auth: true });
  return "detail, shop, likes, user, feed ok";
});

await run("blog like toggle", async () => {
  await resultRequest("blog like on", "PUT", `/blog/like/${state.firstBlogId}`, { auth: true });
  await resultRequest("blog like off", "PUT", `/blog/like/${state.firstBlogId}`, { auth: true });
  return "like toggled twice";
});

await run("blog create", async () => {
  const id = await resultRequest("blog create", "POST", "/blog", {
    auth: true,
    json: {
      shopId,
      title: `Smoke test note ${Date.now()}`,
      content: "Automated functional smoke test content.",
      images: "",
    },
  });
  if (!id) {
    throw new Error("created blog id missing");
  }
  state.createdBlogId = Number(id);
  await resultRequest("created blog detail", "GET", `/blog/${state.createdBlogId}`, { auth: true });
  await resultRequest("my blogs", "GET", "/blog/of/me?current=1", { auth: true });
  return `blog ${state.createdBlogId}`;
});

await run("blog comments", async () => {
  const targetBlogId = state.createdBlogId || state.firstBlogId;
  const saved = await resultRequest("comment save", "POST", "/blog-comments", {
    auth: true,
    json: {
      blogId: targetBlogId,
      parentId: 0,
      answerId: 0,
      content: `Smoke comment ${Date.now()}`,
    },
  });
  assertObject(saved, "saved comment");
  await resultRequest("comments of blog", "GET", `/blog-comments/of/blog?blogId=${targetBlogId}&current=1`);
  await resultRequest("comments of me", "GET", "/blog-comments/of/me?current=1", { auth: true });
  return `comment ${saved.id}`;
});

await run("follow endpoints", async () => {
  const followUserId = state.userId === 2 ? 1 : 2;
  await resultRequest("follow on", "PUT", `/follow/${followUserId}/true`, { auth: true });
  const isFollow = await resultRequest("is follow", "GET", `/follow/or/not/${followUserId}`, { auth: true });
  if (isFollow !== true) {
    throw new Error("follow status did not become true");
  }
  await resultRequest("common follows", "GET", `/follow/common/${followUserId}`, { auth: true });
  await resultRequest("follow off", "PUT", `/follow/${followUserId}/false`, { auth: true });
  return `follow user ${followUserId} toggled`;
});

await run("shop favorites", async () => {
  await resultRequest("favorite on", "PUT", `/shop-favorites/${shopId}/true`, { auth: true });
  const ids = await resultRequest("favorite ids", "GET", "/shop-favorites/ids", { auth: true });
  assertArray(ids, "favorite ids");
  if (!ids.map(Number).includes(shopId)) {
    throw new Error("shop was not in favorite ids");
  }
  await resultRequest("favorite list", "GET", "/shop-favorites/list?current=1", { auth: true });
  await resultRequest("favorite off", "PUT", `/shop-favorites/${shopId}/false`, { auth: true });
  return "favorite toggled";
});

await run("shop visits", async () => {
  await resultRequest("visit record", "POST", `/shop-visits/${shopId}`, { auth: true });
  const visits = await resultRequest("visit list", "GET", "/shop-visits/list?current=1", { auth: true });
  assertArray(visits, "visits");
  await resultRequest("visit clear", "DELETE", "/shop-visits", { auth: true });
  return `${visits.length} visits before clear`;
});

await run("search history", async () => {
  await resultRequest("search record", "POST", `/search-history/record?${encodeQuery({ keyword })}`, { auth: true });
  const mine = await resultRequest("search mine", "GET", "/search-history/mine", { auth: true });
  assertArray(mine, "my search history");
  const hot = await resultRequest("search hot", "GET", "/search-history/hot");
  assertArray(hot, "hot search");
  await resultRequest("search clear", "DELETE", "/search-history/mine", { auth: true });
  return `mine ${mine.length}, hot ${hot.length}`;
});

await run("upload and delete blog image", async () => {
  const form = new FormData();
  const svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"8\" height=\"8\"><rect width=\"8\" height=\"8\" fill=\"red\"/></svg>";
  form.append("file", new Blob([svg], { type: "image/svg+xml" }), "smoke.svg");
  const uploadName = await resultRequest("upload", "POST", "/upload/blog", { auth: true, form });
  if (!uploadName || typeof uploadName !== "string") {
    throw new Error("upload name missing");
  }
  state.uploadName = uploadName;
  await resultRequest("upload delete", "GET", `/upload/blog/delete?${encodeQuery({ name: uploadName })}`, { auth: true });
  return uploadName;
});

await run("voucher order buy/cancel", async () => {
  const orderId = await buyNormalOrder("buy for cancel");
  await resultRequest("cancel order", "PUT", `/voucher-order/cancel/${orderId}`, { auth: true });
  return `cancelled order ${orderId}`;
});

await run("payment create/simulate/status", async () => {
  const orderId = await buyNormalOrder("buy for simulate pay");
  try {
    await resultRequest("payment create", "POST", `/payment/create?${encodeQuery({ orderId, payType: 1 })}`, { auth: true });
    await pollOrderStatus(orderId, 1);
    await resultRequest("payment simulate", "POST", `/payment/simulate/${orderId}`, { auth: true });
    await pollOrderStatus(orderId, 2);
  } catch (error) {
    try {
      await resultRequest("cleanup unpaid order", "PUT", `/voucher-order/cancel/${orderId}`, { auth: true });
    } catch {
      // Best-effort cleanup; preserve the original test failure.
    }
    throw error;
  }
  return `paid order ${orderId}`;
});

await run("payment wechat callback", async () => {
  const orderId = await buyNormalOrder("buy for wechat");
  const payData = await resultRequest("wechat pay", "POST", `/payment/wechat/${orderId}`, { auth: true });
  assertObject(payData, "wechat pay data");
  const callback = await request("POST", `/payment/callback/wechat/${orderId}`, { auth: true });
  assertHttpOk(callback);
  if (callback.text.trim() !== "SUCCESS") {
    throw new Error(`unexpected callback response: ${callback.text}`);
  }
  await pollOrderStatus(orderId, 2);
  return `wechat paid order ${orderId}`;
});

await run("payment alipay callback", async () => {
  const orderId = await buyNormalOrder("buy for alipay");
  const payData = await resultRequest("alipay", "POST", `/payment/alipay/${orderId}`, { auth: true });
  assertObject(payData, "alipay pay data");
  const callback = await request("POST", `/payment/callback/alipay/${orderId}`, { auth: true });
  assertHttpOk(callback);
  if (callback.text.trim() !== "success") {
    throw new Error(`unexpected callback response: ${callback.text}`);
  }
  await pollOrderStatus(orderId, 2);
  return `alipay paid order ${orderId}`;
});

await run("voucher order list", async () => {
  const orders = await resultRequest("my orders", "GET", "/voucher-order/of/me?current=1", { auth: true });
  assertArray(orders, "orders");
  return `${orders.length} orders`;
});

await run("voucher seckill controlled result", async () => {
  const response = await request("POST", `/voucher-order/seckill/${seckillVoucherId}`, { auth: true, timeoutMs: 30000 });
  const body = assertResultShape(response);
  if (!body.success) {
    return `controlled business failure: ${body.errorMsg}`;
  }
  const orderId = body.data;
  if (!orderId) {
    throw new Error("seckill success did not return order id");
  }
  const status = await pollOrderStatusIn(orderId, [1], 15000);
  await resultRequest("cancel seckill order", "PUT", `/voucher-order/cancel/${orderId}`, { auth: true });
  return `seckill order ${orderId} reached status ${status} then cancelled`;
});

await run("ai create/list conversation", async () => {
  const conversation = await rawJsonRequest("POST", "/ai/agent/conversations", { auth: true });
  assertObject(conversation, "conversation");
  if (!conversation.id) {
    throw new Error("conversation id missing");
  }
  state.conversationId = Number(conversation.id);
  const conversations = await rawJsonRequest("GET", "/ai/agent/conversations", { auth: true });
  assertArray(conversations, "conversations");
  return `conversation ${state.conversationId}`;
});

await run("ai messages and chat", async () => {
  const message = await rawJsonRequest("POST", "/ai/agent/messages", {
    auth: true,
    json: {
      conversationId: state.conversationId,
      content: "Smoke test: recommend one nearby dinner option.",
      x: 120.15,
      y: 30.31,
    },
    timeoutMs: 30000,
  });
  assertObject(message, "message response");
  await rawJsonRequest("POST", "/ai/agent/chat", {
    auth: true,
    json: {
      conversationId: state.conversationId,
      prompt: "Smoke test follow-up.",
      x: 120.15,
      y: 30.31,
    },
    timeoutMs: 30000,
  });
  const messages = await rawJsonRequest("GET", `/ai/agent/conversations/${state.conversationId}/messages`, { auth: true });
  assertArray(messages, "conversation messages");
  return `${messages.length} messages`;
});

await run("ai stream opens", async () => {
  const response = await fetch(`${baseUrl}/ai/agent/conversations/${state.conversationId}/stream`, {
    headers: { authorization: state.token },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/event-stream")) {
    throw new Error(`unexpected content type ${contentType}`);
  }
  if (response.body) {
    await response.body.cancel();
  }
  return "event-stream connected";
});

await run("ai profile recommend", async () => {
  const response = await rawJsonRequest("GET", `/ai/agent/profile/recommend?${encodeQuery({ city })}`, {
    auth: true,
    timeoutMs: 90000,
  });
  assertObject(response, "profile recommend");
  if (!response.summary) {
    throw new Error("summary missing");
  }
  return truncate(response.summary, 100);
}, { warn: true });

await run("ai compare shops", async () => {
  const response = await rawJsonRequest("POST", "/ai/agent/compare/shops", {
    auth: true,
    json: { shopIds: [compareShopId, shopId] },
    timeoutMs: 90000,
  });
  assertObject(response, "compare response");
  assertArray(response.items || [], "compare items");
  return truncate(response.summary, 100);
}, { warn: true });

await run("ai recommend", async () => {
  const response = await rawJsonRequest("POST", "/ai/agent/recommend", {
    auth: true,
    json: {
      query: "\u63a8\u8350\u4e00\u5bb6\u9002\u5408\u665a\u9910\u7684\u706b\u9505\u5e97",
      x: 120.15,
      y: 30.31,
      topK: 3,
    },
    timeoutMs: 120000,
  });
  assertObject(response, "recommend response");
  if (!response.summary) {
    throw new Error("summary missing");
  }
  return truncate(response.summary, 100);
}, { warn: true });

await run("ai analyze shop", async () => {
  const response = await rawJsonRequest("GET", `/ai/agent/analyze/shop/${shopId}`, {
    auth: true,
    timeoutMs: 120000,
  });
  assertObject(response, "shop insight");
  if (Number(response.shopId) !== shopId) {
    throw new Error("shop insight id mismatch");
  }
  return truncate(response.summary, 100);
}, { warn: true });

await run("ai index rebuild shop", async () => {
  const response = await rawJsonRequest("POST", `/ai/agent/index/rebuild/shop/${shopId}`, {
    auth: true,
    timeoutMs: 120000,
  });
  assertObject(response, "index rebuild");
  return response.message || response.status || "single shop index rebuilt";
}, { warn: true });

skip("ai index rebuild all", "not executed because full vector rebuild can be slow/costly; startup bootstrap and single-shop rebuild were exercised");

await run("user logout", async () => {
  await resultRequest("logout", "POST", "/user/logout", { auth: true });
  return "logged out";
});

const summary = results.reduce((acc, item) => {
  acc[item.status] = (acc[item.status] || 0) + 1;
  return acc;
}, {});

console.log(JSON.stringify({ baseUrl, summary, results }, null, 2));

if ((summary.FAIL || 0) > 0) {
  process.exitCode = 1;
}
