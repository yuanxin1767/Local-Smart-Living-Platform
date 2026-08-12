package com.hmdp.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.hmdp.dto.BlogCommentDTO;
import com.hmdp.dto.Result;
import com.hmdp.dto.UserDTO;
import com.hmdp.entity.BlogComments;
import com.hmdp.entity.User;
import com.hmdp.mapper.BlogCommentsMapper;
import com.hmdp.service.IBlogCommentsService;
import com.hmdp.service.IBlogService;
import com.hmdp.service.IUserService;
import com.hmdp.utils.SystemConstants;
import com.hmdp.utils.UserHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.stereotype.Service;

import jakarta.annotation.Resource;
import java.util.List;
import java.util.stream.Collectors;

/**
 * <p>
 *  服务实现类
 * </p>
 *
 * @author 虎哥
 * @since 2021-12-22
 */
@Service
public class BlogCommentsServiceImpl extends ServiceImpl<BlogCommentsMapper, BlogComments> implements IBlogCommentsService {

    @Resource
    private IUserService userService;

    @Resource
    private IBlogService blogService;

    @Override
    public Result queryByBlogId(Long blogId, Integer current) {
        if (blogId == null) {
            return Result.fail("笔记ID不能为空");
        }
        Page<BlogComments> page = query()
                .eq("blog_id", blogId)
                .and(wrapper -> wrapper.eq("status", false).or().isNull("status"))
                .orderByAsc("create_time")
                .page(new Page<>(current, SystemConstants.MAX_PAGE_SIZE));
        List<BlogCommentDTO> records = page.getRecords().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return Result.ok(records, page.getTotal());
    }

    @Override
    public Result queryMyComments(Integer current) {
        UserDTO user = UserHolder.getUser();
        Page<BlogComments> page = query()
                .eq("user_id", user.getId())
                .and(wrapper -> wrapper.eq("status", false).or().isNull("status"))
                .orderByDesc("create_time")
                .page(new Page<>(current, SystemConstants.MAX_PAGE_SIZE));
        List<BlogCommentDTO> records = page.getRecords().stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
        return Result.ok(records, page.getTotal());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Result saveComment(BlogComments comment) {
        if (comment == null || comment.getBlogId() == null) {
            return Result.fail("笔记ID不能为空");
        }
        if (blogService.getById(comment.getBlogId()) == null) {
            return Result.fail("笔记不存在");
        }
        String content = comment.getContent() == null ? "" : comment.getContent().trim();
        if (!StringUtils.hasText(content)) {
            return Result.fail("评论内容不能为空");
        }
        if (content.length() > 255) {
            return Result.fail("评论内容不能超过255字");
        }

        UserDTO user = UserHolder.getUser();
        comment.setUserId(user.getId());
        comment.setContent(content);
        comment.setParentId(comment.getParentId() == null ? 0L : comment.getParentId());
        comment.setAnswerId(comment.getAnswerId() == null ? 0L : comment.getAnswerId());
        comment.setLiked(0);
        comment.setStatus(false);

        boolean saved = save(comment);
        if (!saved) {
            return Result.fail("发表评论失败");
        }
        blogService.update()
                .setSql("comments = IFNULL(comments, 0) + 1")
                .eq("id", comment.getBlogId())
                .update();
        return Result.ok(toDTO(comment));
    }

    private BlogCommentDTO toDTO(BlogComments comment) {
        BlogCommentDTO dto = new BlogCommentDTO();
        dto.setId(comment.getId());
        dto.setUserId(comment.getUserId());
        dto.setBlogId(comment.getBlogId());
        dto.setParentId(comment.getParentId());
        dto.setAnswerId(comment.getAnswerId());
        dto.setContent(comment.getContent());
        dto.setLiked(comment.getLiked() == null ? 0 : comment.getLiked());
        dto.setCreateTime(comment.getCreateTime());

        User user = userService.getById(comment.getUserId());
        if (user != null) {
            dto.setName(user.getNickName());
            dto.setIcon(user.getIcon());
        }
        return dto;
    }
}
