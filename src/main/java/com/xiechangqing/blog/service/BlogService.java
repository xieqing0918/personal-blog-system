package com.xiechangqing.blog.service;

import com.xiechangqing.blog.dao.BlogDao;
import com.xiechangqing.blog.dao.CommentDao;
import com.xiechangqing.blog.dao.UserDao;
import com.xiechangqing.blog.dto.BlogVO;
import com.xiechangqing.blog.dto.MyStats;
import com.xiechangqing.blog.dto.PageResult;
import com.xiechangqing.blog.dto.Requests.BlogRequest;
import com.xiechangqing.blog.dto.SiteStats;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.model.Blog;
import com.xiechangqing.blog.util.DBUtil;
import com.xiechangqing.blog.util.ValidationUtil;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

public class BlogService {
    private static final int MAX_PAGE_SIZE = 50;
    private final BlogDao blogDao = new BlogDao();
    private final UserDao userDao = new UserDao();
    private final CommentDao commentDao = new CommentDao();

    public PageResult<BlogVO> list(int page, int size, String keyword, Long authorId) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        String safeKeyword = keyword == null ? "" : keyword.trim();
        if (safeKeyword.length() > 50) {
            throw BizException.badRequest("搜索关键词不能超过 50 个字符");
        }
        try (Connection conn = DBUtil.getConnection()) {
            long total = blogDao.count(conn, safeKeyword, authorId);
            List<BlogVO> items = blogDao.findPage(conn, safeKeyword, authorId, (safePage - 1) * safeSize, safeSize)
                    .stream()
                    .map(blog -> BlogVO.from(blog, false))
                    .collect(Collectors.toList());
            return new PageResult<>(items, safePage, safeSize, total);
        } catch (SQLException e) {
            throw new IllegalStateException("查询博客列表时数据库操作失败", e);
        }
    }

    public PageResult<BlogVO> listMine(long userId, int page, int size) {
        return list(page, size, "", userId);
    }

    public BlogVO detail(long id) {
        try (Connection conn = DBUtil.getConnection()) {
            Blog blog = blogDao.findById(conn, id)
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            blogDao.incrementViewCount(conn, id);
            blog.setViewCount((blog.getViewCount() == null ? 0 : blog.getViewCount()) + 1);
            return BlogVO.from(blog, true);
        } catch (SQLException e) {
            throw new IllegalStateException("查询博客详情时数据库操作失败", e);
        }
    }

    public BlogVO create(long userId, BlogRequest req) {
        if (req == null) {
            throw BizException.badRequest("请求内容不能为空");
        }
        LocalDateTime now = LocalDateTime.now();
        Blog blog = new Blog();
        blog.setUserId(userId);
        applyRequest(blog, req);
        blog.setCreatedAt(now);
        blog.setUpdatedAt(now);
        try (Connection conn = DBUtil.getConnection()) {
            long id = blogDao.insert(conn, blog);
            Blog saved = blogDao.findById(conn, id)
                    .orElseThrow(() -> new IllegalStateException("新建博客后未能查询到记录"));
            return BlogVO.from(saved, true);
        } catch (SQLException e) {
            throw new IllegalStateException("发布博客时数据库操作失败", e);
        }
    }

    public BlogVO update(long userId, long blogId, BlogRequest req) {
        if (req == null) {
            throw BizException.badRequest("请求内容不能为空");
        }
        try (Connection conn = DBUtil.getConnection()) {
            Blog existing = blogDao.findById(conn, blogId)
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            if (!existing.getUserId().equals(userId)) {
                throw BizException.forbidden("只能编辑自己发布的博客");
            }
            applyRequest(existing, req);
            existing.setUpdatedAt(LocalDateTime.now());
            if (!blogDao.update(conn, existing)) {
                throw BizException.forbidden("只能编辑自己发布的博客");
            }
            Blog saved = blogDao.findById(conn, blogId)
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            return BlogVO.from(saved, true);
        } catch (SQLException e) {
            throw new IllegalStateException("更新博客时数据库操作失败", e);
        }
    }

    public void delete(long userId, long blogId) {
        try (Connection conn = DBUtil.getConnection()) {
            Blog existing = blogDao.findById(conn, blogId)
                    .orElseThrow(() -> BizException.notFound("这篇博客不存在或已被删除"));
            if (!existing.getUserId().equals(userId)) {
                throw BizException.forbidden("只能删除自己发布的博客");
            }
            if (!blogDao.delete(conn, blogId, userId)) {
                throw BizException.forbidden("只能删除自己发布的博客");
            }
        } catch (SQLException e) {
            throw new IllegalStateException("删除博客时数据库操作失败", e);
        }
    }

    public SiteStats overview() {
        try (Connection conn = DBUtil.getConnection()) {
            return new SiteStats(
                    blogDao.count(conn, null, null),
                    userDao.countAll(conn),
                    commentDao.countAll(conn)
            );
        } catch (SQLException e) {
            throw new IllegalStateException("统计站点数据时数据库操作失败", e);
        }
    }

    public MyStats myStats(long userId) {
        try (Connection conn = DBUtil.getConnection()) {
            return new MyStats(
                    blogDao.count(conn, null, userId),
                    blogDao.sumViewsByUser(conn, userId),
                    blogDao.countCommentsByUser(conn, userId),
                    blogDao.sumContentLengthByUser(conn, userId)
            );
        } catch (SQLException e) {
            throw new IllegalStateException("统计个人数据时数据库操作失败", e);
        }
    }

    private void applyRequest(Blog blog, BlogRequest req) {
        String title = ValidationUtil.requireText(req.getTitle(), "标题", 2, 80);
        String content = ValidationUtil.requireText(req.getContent(), "正文", 10, 50000);
        String summary = ValidationUtil.buildSummary(req.getSummary(), content);
        String tags = ValidationUtil.normalizeTags(req.getTags());
        blog.setTitle(title);
        blog.setSummary(summary);
        blog.setContent(content);
        blog.setTags(tags);
    }
}