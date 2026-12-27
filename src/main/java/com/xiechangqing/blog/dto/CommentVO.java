package com.xiechangqing.blog.dto;

import com.xiechangqing.blog.model.Comment;

import java.time.LocalDateTime;

public class CommentVO {
    private Long id;
    private Long blogId;
    private Long userId;
    private String authorName;
    private String content;
    private LocalDateTime createdAt;

    public static CommentVO from(Comment comment) {
        CommentVO vo = new CommentVO();
        vo.id = comment.getId();
        vo.blogId = comment.getBlogId();
        vo.userId = comment.getUserId();
        vo.authorName = comment.getAuthorName();
        vo.content = comment.getContent();
        vo.createdAt = comment.getCreatedAt();
        return vo;
    }

    public Long getId() {
        return id;
    }

    public Long getBlogId() {
        return blogId;
    }

    public Long getUserId() {
        return userId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}