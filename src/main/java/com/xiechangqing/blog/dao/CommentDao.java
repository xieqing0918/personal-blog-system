package com.xiechangqing.blog.dao;

import com.xiechangqing.blog.model.Comment;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class CommentDao {
    public List<Comment> findByBlog(Connection conn, long blogId, int offset, int limit) throws SQLException {
        String sql = "SELECT c.id, c.blog_id, c.user_id, c.content, c.created_at, u.nickname AS author_name "
                + "FROM comments c JOIN users u ON c.user_id = u.id "
                + "WHERE c.blog_id = ? ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?";
        List<Comment> comments = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, blogId);
            ps.setInt(2, limit);
            ps.setInt(3, offset);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    comments.add(mapRow(rs));
                }
            }
        }
        return comments;
    }

    public long countByBlog(Connection conn, long blogId) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM comments WHERE blog_id = ?")) {
            ps.setLong(1, blogId);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getLong(1);
            }
        }
    }

    public Optional<Comment> findById(Connection conn, long id) throws SQLException {
        String sql = "SELECT c.id, c.blog_id, c.user_id, c.content, c.created_at, u.nickname AS author_name "
                + "FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(mapRow(rs)) : Optional.empty();
            }
        }
    }

    public long insert(Connection conn, Comment comment) throws SQLException {
        String sql = "INSERT INTO comments (blog_id, user_id, content, created_at) VALUES (?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, comment.getBlogId());
            ps.setLong(2, comment.getUserId());
            ps.setString(3, comment.getContent());
            ps.setTimestamp(4, Timestamp.valueOf(comment.getCreatedAt()));
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getLong(1);
                }
            }
        }
        throw new SQLException("创建评论失败，未获得主键");
    }

    public boolean deleteById(Connection conn, long id) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("DELETE FROM comments WHERE id = ?")) {
            ps.setLong(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public long countAll(Connection conn) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM comments");
             ResultSet rs = ps.executeQuery()) {
            rs.next();
            return rs.getLong(1);
        }
    }

    private Comment mapRow(ResultSet rs) throws SQLException {
        Comment comment = new Comment();
        comment.setId(rs.getLong("id"));
        comment.setBlogId(rs.getLong("blog_id"));
        comment.setUserId(rs.getLong("user_id"));
        comment.setContent(rs.getString("content"));
        comment.setAuthorName(rs.getString("author_name"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        comment.setCreatedAt(createdAt == null ? null : createdAt.toLocalDateTime());
        return comment;
    }
}