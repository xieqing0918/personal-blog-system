package com.xiechangqing.blog.dto;

import com.xiechangqing.blog.model.Blog;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class BlogVO {
    private Long id;
    private Long userId;
    private String title;
    private String summary;
    private String content;
    private List<String> tags;
    private int viewCount;
    private int commentCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String authorName;

    public static BlogVO from(Blog blog, boolean includeContent) {
        BlogVO vo = new BlogVO();
        vo.id = blog.getId();
        vo.userId = blog.getUserId();
        vo.title = blog.getTitle();
        vo.summary = blog.getSummary();
        vo.content = includeContent ? blog.getContent() : null;
        vo.tags = splitTags(blog.getTags());
        vo.viewCount = blog.getViewCount() == null ? 0 : blog.getViewCount();
        vo.commentCount = blog.getCommentCount() == null ? 0 : blog.getCommentCount();
        vo.createdAt = blog.getCreatedAt();
        vo.updatedAt = blog.getUpdatedAt();
        vo.authorName = blog.getAuthorName();
        return vo;
    }

    public static List<String> splitTags(String raw) {
        if (raw == null || raw.trim().isEmpty()) {
            return Collections.emptyList();
        }
        List<String> tags = new ArrayList<>();
        Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(item -> !item.isEmpty())
                .forEach(tags::add);
        return tags;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getTitle() {
        return title;
    }

    public String getSummary() {
        return summary;
    }

    public String getContent() {
        return content;
    }

    public List<String> getTags() {
        return tags;
    }

    public int getViewCount() {
        return viewCount;
    }

    public int getCommentCount() {
        return commentCount;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public String getAuthorName() {
        return authorName;
    }
}