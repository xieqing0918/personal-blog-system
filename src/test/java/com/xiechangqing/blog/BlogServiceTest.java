package com.xiechangqing.blog;

import com.xiechangqing.blog.dto.BlogVO;
import com.xiechangqing.blog.dto.CommentVO;
import com.xiechangqing.blog.dto.MyStats;
import com.xiechangqing.blog.dto.PageResult;
import com.xiechangqing.blog.dto.Requests.BlogRequest;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.model.User;
import com.xiechangqing.blog.service.BlogService;
import com.xiechangqing.blog.service.CommentService;
import com.xiechangqing.blog.service.UserService;
import com.xiechangqing.blog.util.DBUtil;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BlogServiceTest {
    private static final UserService USER_SERVICE = new UserService();
    private static final BlogService BLOG_SERVICE = new BlogService();
    private static final CommentService COMMENT_SERVICE = new CommentService();

    @BeforeAll
    static void initDatabase() throws Exception {
        System.setProperty("blog.db.driver", "org.h2.Driver");
        System.setProperty("blog.db.url", "jdbc:h2:mem:blog_test;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1");
        System.setProperty("blog.db.username", "sa");
        System.setProperty("blog.db.password", "");
        String schema;
        try (var in = BlogServiceTest.class.getResourceAsStream("/schema-test.sql")) {
            assertNotNull(in);
            schema = new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
        try (Connection conn = DBUtil.getConnection(); Statement st = conn.createStatement()) {
            for (String sql : schema.split(";")) {
                if (!sql.trim().isEmpty()) {
                    st.execute(sql);
                }
            }
        }
    }

    @BeforeEach
    void cleanTables() throws Exception {
        try (Connection conn = DBUtil.getConnection(); Statement st = conn.createStatement()) {
            st.execute("DELETE FROM comments");
            st.execute("DELETE FROM blogs");
            st.execute("DELETE FROM users");
        }
    }

    @Test
    void registerAndLoginFlow() {
        User user = USER_SERVICE.register("Xie_01", "谢昌清", "abc12345");
        assertEquals("xie_01", user.getUsername());
        assertFalse(user.getPasswordHash().contains("abc12345"));

        BizException wrong = assertThrows(BizException.class,
                () -> USER_SERVICE.login("xie_01", "wrong-password"));
        assertEquals(401, wrong.getStatus());

        User logged = USER_SERVICE.login("xie_01", "abc12345");
        assertEquals(user.getId(), logged.getId());

        BizException duplicate = assertThrows(BizException.class,
                () -> USER_SERVICE.register("xie_01", "另一个人", "abc12345"));
        assertEquals(409, duplicate.getStatus());
    }

    @Test
    void blogCrudSearchAndOwnership() {
        User owner = USER_SERVICE.register("owner01", "作者甲", "abc12345");
        User other = USER_SERVICE.register("other01", "作者乙", "abc12345");

        BlogVO created = BLOG_SERVICE.create(owner.getId(), blogRequest(
                "JDBC 入门笔记", "", "# JDBC 入门\n\n使用 PreparedStatement 执行参数化 SQL。", "Java,MySQL,JDBC"));
        assertNotNull(created.getId());
        assertTrue(created.getSummary().contains("JDBC 入门"));
        assertFalse(created.getSummary().startsWith("#"));
        assertEquals(3, created.getTags().size());

        BlogVO detail = BLOG_SERVICE.detail(created.getId());
        assertEquals(1, detail.getViewCount());
        assertTrue(detail.getContent().contains("PreparedStatement"));

        PageResult<BlogVO> searched = BLOG_SERVICE.list(1, 8, "PreparedStatement", null);
        assertEquals(1, searched.getTotal());
        assertFalse(searched.getItems().get(0).getContent() != null);
        PageResult<BlogVO> byTag = BLOG_SERVICE.list(1, 8, "JDBC", null);
        assertEquals(1, byTag.getTotal());

        BlogRequest update = blogRequest("JDBC 入门笔记（修订）", "更新后的摘要", "# 新正文\n\n这是修改后的完整正文内容。", "Java,MySQL");
        BizException forbiddenUpdate = assertThrows(BizException.class,
                () -> BLOG_SERVICE.update(other.getId(), created.getId(), update));
        assertEquals(403, forbiddenUpdate.getStatus());

        BlogVO updated = BLOG_SERVICE.update(owner.getId(), created.getId(), update);
        assertEquals("JDBC 入门笔记（修订）", updated.getTitle());
        assertEquals("更新后的摘要", updated.getSummary());

        BizException forbiddenDelete = assertThrows(BizException.class,
                () -> BLOG_SERVICE.delete(other.getId(), created.getId()));
        assertEquals(403, forbiddenDelete.getStatus());

        BLOG_SERVICE.delete(owner.getId(), created.getId());
        BizException missing = assertThrows(BizException.class, () -> BLOG_SERVICE.detail(created.getId()));
        assertEquals(404, missing.getStatus());
    }

    @Test
    void commentLifecycleAndPermissions() {
        User author = USER_SERVICE.register("author01", "博主", "abc12345");
        User reader = USER_SERVICE.register("reader01", "读者", "abc12345");
        User stranger = USER_SERVICE.register("stranger01", "路人", "abc12345");
        BlogVO blog = BLOG_SERVICE.create(author.getId(),
                blogRequest("Servlet 学习总结", "摘要", "# Servlet\n\nServlet 负责接收请求并返回响应。", "JavaWeb"));

        CommentVO comment = COMMENT_SERVICE.add(reader.getId(), blog.getId(), "写得很清楚，收藏了。");
        assertEquals("读者", comment.getAuthorName());
        PageResult<CommentVO> list = COMMENT_SERVICE.list(blog.getId(), 1, 50);
        assertEquals(1, list.getTotal());
        assertEquals("写得很清楚，收藏了。", list.getItems().get(0).getContent());

        BizException forbidden = assertThrows(BizException.class,
                () -> COMMENT_SERVICE.delete(stranger.getId(), comment.getId()));
        assertEquals(403, forbidden.getStatus());

        COMMENT_SERVICE.delete(reader.getId(), comment.getId());
        assertEquals(0, COMMENT_SERVICE.list(blog.getId(), 1, 50).getTotal());

        CommentVO second = COMMENT_SERVICE.add(reader.getId(), blog.getId(), "期待下一篇。");
        COMMENT_SERVICE.delete(author.getId(), second.getId());
        assertEquals(0, COMMENT_SERVICE.list(blog.getId(), 1, 50).getTotal());
    }

    @Test
    void validationAndPersonalStats() {
        User user = USER_SERVICE.register("stats01", "数据测试", "abc12345");
        BizException shortContent = assertThrows(BizException.class,
                () -> BLOG_SERVICE.create(user.getId(), blogRequest("标题", "", "太短", "")));
        assertEquals(400, shortContent.getStatus());

        BizException tooManyTags = assertThrows(BizException.class,
                () -> BLOG_SERVICE.create(user.getId(), blogRequest(
                        "标题正常", "", "这是一段长度足够的博客正文内容。", "1,2,3,4,5,6")));
        assertEquals(400, tooManyTags.getStatus());

        BLOG_SERVICE.create(user.getId(),
                blogRequest("第一篇博客", "", "# 第一篇\n\n这是第一篇博客的正文内容，用来统计字数。", "随笔"));
        BlogVO second = BLOG_SERVICE.create(user.getId(),
                blogRequest("第二篇博客", "", "第二篇博客没有标题标记，直接写正文内容。", "随笔,学习"));
        BLOG_SERVICE.detail(second.getId());
        COMMENT_SERVICE.add(user.getId(), second.getId(), "自评一条。");

        MyStats stats = BLOG_SERVICE.myStats(user.getId());
        assertEquals(2, stats.getBlogCount());
        assertEquals(1, stats.getViewCount());
        assertEquals(1, stats.getCommentCount());
        assertTrue(stats.getWordCount() > 20);
        assertEquals(1, BLOG_SERVICE.overview().getAuthorCount());
    }

    private BlogRequest blogRequest(String title, String summary, String content, String tags) {
        BlogRequest req = new BlogRequest();
        req.setTitle(title);
        req.setSummary(summary);
        req.setContent(content);
        req.setTags(tags);
        return req;
    }
}