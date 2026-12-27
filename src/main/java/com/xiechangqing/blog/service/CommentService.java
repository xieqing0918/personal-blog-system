package com.xiechangqing.blog.service;

import com.xiechangqing.blog.dao.BlogDao;
import com.xiechangqing.blog.dao.CommentDao;
import com.xiechangqing.blog.dto.CommentVO;
import com.xiechangqing.blog.dto.PageResult;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.model.Blog;
import com.xiechangqing.blog.model.Comment;
import com.xiechangqing.blog.util.DBUtil;
import com.xiechangqing.blog.util.ValidationUtil;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

public class CommentService {
    private static final int MAX_PAGE_SIZE = 100;
    private final CommentDao commentDao = new CommentDao();
    private final BlogDao blogDao = new BlogDao();

    public PageResult<CommentVO> list(long blogId, int page, int size) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        try (Connection conn = DBUtil.getConnection()) {
            blogDao.findById(conn, blogId)
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            long total = commentDao.countByBlog(conn, blogId);
            List<CommentVO> items = commentDao.findByBlog(conn, blogId, (safePage - 1) * safeSize, safeSize)
                    .stream()
                    .map(CommentVO::from)
                    .collect(Collectors.toList());
            return new PageResult<>(items, safePage, safeSize, total);
        } catch (SQLException e) {
            throw new IllegalStateException("查询评论时数据库操作失败", e);
        }
    }

    public CommentVO add(long userId, long blogId, String rawContent) {
        String content = ValidationUtil.requireText(rawContent, "评论内容", 1, 500);
        try (Connection conn = DBUtil.getConnection()) {
            blogDao.findById(conn, blogId)
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            Comment comment = new Comment();
            comment.setBlogId(blogId);
            comment.setUserId(userId);
            comment.setContent(content);
            comment.setCreatedAt(LocalDateTime.now());
            long id = commentDao.insert(conn, comment);
            Comment saved = commentDao.findById(conn, id)
                    .orElseThrow(() -> new IllegalStateException("新增评论后未能查询到记录"));
            return CommentVO.from(saved);
        } catch (SQLException e) {
            throw new IllegalStateException("发表评论时数据库操作失败", e);
        }
    }

    public void delete(long userId, long commentId) {
        try (Connection conn = DBUtil.getConnection()) {
            Comment comment = commentDao.findById(conn, commentId)
                    .orElseThrow(() -> BizException.notFound("这条评论不存在或已被删除"));
            Blog blog = blogDao.findById(conn, comment.getBlogId())
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            boolean commentAuthor = comment.getUserId().equals(userId);
            boolean blogAuthor = blog.getUserId().equals(userId);
            if (!commentAuthor && !blogAuthor) {
                throw BizException.forbidden("只能删除自己的评论或自己博客下的评论");
            }
            commentDao.deleteById(conn, commentId);
        } catch (SQLException e) {
            throw new IllegalStateException("删除评论时数据库操作失败", e);
        }
    }
}