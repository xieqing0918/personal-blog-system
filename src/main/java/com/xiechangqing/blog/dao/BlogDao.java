package com.xiechangqing.blog.dao;

import com.xiechangqing.blog.model.Blog;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class BlogDao {
    private static final String BASE_SELECT =
            "SELECT b.id, b.user_id, b.title, b.summary, b.tags, b.view_count, "
                    + "b.created_at, b.updated_at, u.nickname AS author_name, "
                    + "(SELECT COUNT(*) FROM comments c WHERE c.blog_id = b.id) AS comment_count "
                    + "FROM blogs b JOIN users u ON b.user_id = u.id ";

    public long insert(Connection conn, Blog blog) throws SQLException {
        String sql = "INSERT INTO blogs (user_id, title, summary, content, tags, view_count, created_at, updated_at) "
                + "VALUES (?, ?, ?, ?, ?, 0, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, blog.getUserId());
            ps.setString(2, blog.getTitle());
            ps.setString(3, blog.getSummary());
            ps.setString(4, blog.getContent());
            ps.setString(5, blog.getTags());
            ps.setTimestamp(6, Timestamp.valueOf(blog.getCreatedAt()));
            ps.setTimestamp(7, Timestamp.valueOf(blog.getUpdatedAt()));
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getLong(1);
                }
            }
        }
        throw new SQLException("创建博客失败，未获得主键");
    }

    public boolean update(Connection conn, Blog blog) throws SQLException {
        String sql = "UPDATE blogs SET title = ?, summary = ?, content = ?, tags = ?, updated_at = ? "
                + "WHERE id = ? AND user_id = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, blog.getTitle());
            ps.setString(2, blog.getSummary());
            ps.setString(3, blog.getContent());
            ps.setString(4, blog.getTags());
            ps.setTimestamp(5, Timestamp.valueOf(blog.getUpdatedAt()));
            ps.setLong(6, blog.getId());
            ps.setLong(7, blog.getUserId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean delete(Connection conn, long id, long userId) throws SQLException {
        String sql = "DELETE FROM blogs WHERE id = ? AND user_id = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    public Optional<Blog> findById(Connection conn, long id) throws SQLException {
        String sql = "SELECT b.id, b.user_id, b.title, b.summary, b.content, b.tags, b.view_count, "
                + "b.created_at, b.updated_at, u.nickname AS author_name, "
                + "(SELECT COUNT(*) FROM comments c WHERE c.blog_id = b.id) AS comment_count "
                + "FROM blogs b JOIN users u ON b.user_id = u.id WHERE b.id = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(mapRow(rs, true)) : Optional.empty();
            }
        }
    }

    public List<Blog> findPage(Connection conn, String keyword, Long authorId, int offset, int limit) throws SQLException {
        List<Object> params = new ArrayList<>();
        String where = buildWhere(keyword, authorId, params);
        String sql = BASE_SELECT + where + " ORDER BY b.created_at DESC, b.id DESC LIMIT ? OFFSET ?";
        params.add(limit);
        params.add(offset);
        List<Blog> blogs = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            bind(ps, params);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    blogs.add(mapRow(rs, false));
                }
            }
        }
        return blogs;
    }

    public long count(Connection conn, String keyword, Long authorId) throws SQLException {
        List<Object> params = new ArrayList<>();
        String where = buildWhere(keyword, authorId, params);
        String sql = "SELECT COUNT(*) FROM blogs b " + where;
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            bind(ps, params);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getLong(1);
            }
        }
    }

    public void incrementViewCount(Connection conn, long id) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("UPDATE blogs SET view_count = view_count + 1 WHERE id = ?")) {
            ps.setLong(1, id);
            ps.executeUpdate();
        }
    }

    public long sumViewsByUser(Connection conn, long userId) throws SQLException {
        return queryLong(conn, "SELECT COALESCE(SUM(view_count), 0) FROM blogs WHERE user_id = ?", userId);
    }

    public long sumContentLengthByUser(Connection conn, long userId) throws SQLException {
        return queryLong(conn, "SELECT COALESCE(SUM(CHAR_LENGTH(content)), 0) FROM blogs WHERE user_id = ?", userId);
    }

    public long countCommentsByUser(Connection conn, long userId) throws SQLException {
        return queryLong(conn,
                "SELECT COUNT(*) FROM comments c JOIN blogs b ON c.blog_id = b.id WHERE b.user_id = ?", userId);
    }

    private long queryLong(Connection conn, String sql, long userId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getLong(1);
            }
        }
    }

    private String buildWhere(String keyword, Long authorId, List<Object> params) {
        StringBuilder where = new StringBuilder("WHERE 1 = 1 ");
        if (authorId != null) {
            where.append("AND b.user_id = ? ");
            params.add(authorId);
        }
        if (keyword != null && !keyword.isBlank()) {
            String pattern = "%" + escapeLike(keyword.trim()) + "%";
            where.append("AND (b.title LIKE ? ESCAPE '!' OR b.summary LIKE ? ESCAPE '!' OR b.tags LIKE ? ESCAPE '!' OR b.content LIKE ? ESCAPE '!') ");
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }
        return where.toString();
    }

    private String escapeLike(String value) {
        return value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }

    private void bind(PreparedStatement ps, List<Object> params) throws SQLException {
        for (int i = 0; i < params.size(); i++) {
            Object param = params.get(i);
            if (param instanceof Long) {
                ps.setLong(i + 1, (Long) param);
            } else if (param instanceof Integer) {
                ps.setInt(i + 1, (Integer) param);
            } else {
                ps.setString(i + 1, String.valueOf(param));
            }
        }
    }

    private Blog mapRow(ResultSet rs, boolean includeContent) throws SQLException {
        Blog blog = new Blog();
        blog.setId(rs.getLong("id"));
        blog.setUserId(rs.getLong("user_id"));
        blog.setTitle(rs.getString("title"));
        blog.setSummary(rs.getString("summary"));
        if (includeContent) {
            blog.setContent(rs.getString("content"));
        }
        blog.setTags(rs.getString("tags"));
        blog.setViewCount(rs.getInt("view_count"));
        blog.setCommentCount(rs.getInt("comment_count"));
        blog.setAuthorName(rs.getString("author_name"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        Timestamp updatedAt = rs.getTimestamp("updated_at");
        blog.setCreatedAt(createdAt == null ? null : createdAt.toLocalDateTime());
        blog.setUpdatedAt(updatedAt == null ? null : updatedAt.toLocalDateTime());
        return blog;
    }
}