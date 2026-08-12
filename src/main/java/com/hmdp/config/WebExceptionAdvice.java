package com.hmdp.config;

import com.hmdp.dto.Result;
import com.hmdp.utils.RateLimitExceededException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class WebExceptionAdvice {

    @ExceptionHandler(RateLimitExceededException.class)
    public Result handleRateLimitExceededException(RateLimitExceededException e) {
        log.warn("请求触发限流: {}", e.getMessage());
        return Result.fail("AI 请求过于频繁，请稍后再试");
    }

    @ExceptionHandler(RuntimeException.class)
    public Result handleRuntimeException(RuntimeException e) {
        log.error(e.toString(), e);
        return Result.fail(resolveErrorMessage(e));
    }

    @ExceptionHandler(Exception.class)
    public Result handleException(Exception e) {
        log.error(e.toString(), e);
        return Result.fail(resolveErrorMessage(e));
    }

    private String resolveErrorMessage(Throwable e) {
        String message = e.getMessage();
        String fullText = String.valueOf(e);
        String lowerText = (fullText + " " + message).toLowerCase();

        if (lowerText.contains("insufficient_quota")
                || lowerText.contains("exceeded your current quota")
                || lowerText.contains("quota")) {
            return "AI 模型服务额度不足，请检查百炼/OpenAI 账号额度或更换可用 API Key";
        }
        if (lowerText.contains("429") || lowerText.contains("rate limit")) {
            return "AI 模型服务触发限流，请稍后重试或更换更高额度的模型/Key";
        }
        if (lowerText.contains("401") || lowerText.contains("unauthorized")
                || lowerText.contains("invalid api key")) {
            return "AI API Key 无效或无权限，请检查 .env.local 中的 SPRING_AI_OPENAI_API_KEY";
        }
        if (lowerText.contains("404") && lowerText.contains("model")) {
            return "AI 模型名不可用，请检查 .env.local 中的模型名称是否在百炼控制台已开通";
        }
        if (lowerText.contains("connect timed out")
                || lowerText.contains("read timed out")
                || lowerText.contains("i/o error")) {
            return "AI 模型服务连接超时，请检查网络、代理或百炼 base-url 配置";
        }
        if (message != null && message.length() <= 120
                && !lowerText.contains("sk-")
                && !lowerText.contains("api_key")) {
            return message;
        }
        return "服务器异常，请查看后端控制台日志";
    }
}
