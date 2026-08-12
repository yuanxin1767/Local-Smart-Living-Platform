package com.hmdp.controller;

import cn.hutool.core.io.FileUtil;
import cn.hutool.core.util.StrUtil;
import com.hmdp.dto.Result;
import com.hmdp.utils.SlidingWindowLimit;
import com.hmdp.utils.SystemConstants;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("upload")
@SlidingWindowLimit(globalLimit = true)
public class UploadController {

    private static final Set<String> ALLOWED_IMAGE_SUFFIXES = new HashSet<>(
            Arrays.asList("jpg", "jpeg", "png", "gif", "webp", "svg")
    );

    @PostMapping("blog")
    public Result uploadImage(@RequestParam("file") MultipartFile image) {
        if (image == null || image.isEmpty()) {
            return Result.fail("请选择要上传的图片");
        }
        try {
            String originalFilename = image.getOriginalFilename();
            String fileName = createNewFileName(originalFilename);
            image.transferTo(resolveUploadFile(fileName));
            log.debug("file uploaded: {}", fileName);
            return Result.ok(fileName);
        } catch (IllegalArgumentException e) {
            return Result.fail(e.getMessage());
        } catch (IOException e) {
            throw new RuntimeException("file upload failed", e);
        }
    }

    @GetMapping("/blog/delete")
    public Result deleteBlogImg(@RequestParam("name") String filename) {
        try {
            File file = resolveUploadFile(filename);
            if (file.isDirectory()) {
                return Result.fail("invalid file name");
            }
            FileUtil.del(file);
            return Result.ok();
        } catch (IllegalArgumentException e) {
            return Result.fail(e.getMessage());
        } catch (IOException e) {
            throw new RuntimeException("file delete failed", e);
        }
    }

    private String createNewFileName(String originalFilename) {
        String suffix = normalizeImageSuffix(originalFilename);
        String name = UUID.randomUUID().toString();
        int hash = name.hashCode();
        int d1 = hash & 0xF;
        int d2 = (hash >> 4) & 0xF;
        File dir = new File(SystemConstants.IMAGE_UPLOAD_DIR, StrUtil.format("blogs/{}/{}", d1, d2));
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IllegalStateException("创建上传目录失败");
        }
        return StrUtil.format("/blogs/{}/{}/{}.{}", d1, d2, name, suffix);
    }

    private String normalizeImageSuffix(String originalFilename) {
        if (StrUtil.isBlank(originalFilename)) {
            throw new IllegalArgumentException("图片文件名不能为空");
        }
        String suffix = StrUtil.subAfter(originalFilename, ".", true);
        if (StrUtil.isBlank(suffix)) {
            throw new IllegalArgumentException("图片格式不支持");
        }
        suffix = suffix.toLowerCase(Locale.ROOT);
        if (!ALLOWED_IMAGE_SUFFIXES.contains(suffix)) {
            throw new IllegalArgumentException("仅支持 jpg、png、gif、webp、svg 图片");
        }
        return suffix;
    }

    private File resolveUploadFile(String publicPath) throws IOException {
        String relativePath = publicPath == null ? "" : publicPath.trim();
        while (relativePath.startsWith("/") || relativePath.startsWith("\\")) {
            relativePath = relativePath.substring(1);
        }
        File uploadRoot = new File(SystemConstants.IMAGE_UPLOAD_DIR).getCanonicalFile();
        File uploadFile = new File(uploadRoot, relativePath).getCanonicalFile();
        if (!uploadFile.toPath().startsWith(uploadRoot.toPath())) {
            throw new IllegalArgumentException("invalid file name");
        }
        return uploadFile;
    }
}
