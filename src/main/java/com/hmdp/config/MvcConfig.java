package com.hmdp.config;

import com.hmdp.utils.LoginInterceptor;
import com.hmdp.utils.RefreshTokenInterceptor;
import com.hmdp.utils.SystemConstants;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import jakarta.annotation.Resource;
import java.io.File;

@Configuration
public class MvcConfig implements WebMvcConfigurer {

    @Resource
    private StringRedisTemplate stringRedisTemplate;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // 登录拦截器
        registry.addInterceptor(new LoginInterceptor())
                .excludePathPatterns(
                        "/",
                        "/index.html",
                        "/favicon.ico",
                        "/error",
                        "/**/*.css",
                        "/**/*.js",
                        "/**/*.png",
                        "/**/*.jpg",
                        "/**/*.jpeg",
                        "/**/*.svg",
                        "/**/*.ico",
                        "/shop/**",
                        "/voucher/**",
                        "/shop-type/**",
                        "/blogs/**",
                        "/blog/hot",
                        "/blog/*",
                        "/blog/likes/*",
                        "/blog/of/shop",
                        "/blog/of/user",
                        "/blog-comments/of/blog",
                        "/search-history/record",
                        "/search-history/hot",
                        "/user/code",
                        "/user/login"
                ).order(1);
        // token刷新的拦截器
        registry.addInterceptor(new RefreshTokenInterceptor(stringRedisTemplate)).addPathPatterns("/**").order(0);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        File blogsDir = new File(SystemConstants.IMAGE_UPLOAD_DIR, "blogs");
        if (!blogsDir.exists()) {
            blogsDir.mkdirs();
        }
        registry.addResourceHandler("/blogs/**")
                .addResourceLocations(blogsDir.toURI().toString());
    }
}
