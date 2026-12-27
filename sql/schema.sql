-- 个人博客管理系统数据库初始化脚本
-- 适用版本：MySQL 8.0+
CREATE DATABASE IF NOT EXISTS blog_db
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE blog_db;

CREATE TABLE IF NOT EXISTS users (
    id            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '用户主键',
    username      VARCHAR(32)  NOT NULL COMMENT '登录账号',
    password_hash VARCHAR(255) NOT NULL COMMENT '加盐密码哈希',
    nickname      VARCHAR(32)  NOT NULL COMMENT '展示昵称',
    bio           VARCHAR(160) NOT NULL DEFAULT '' COMMENT '个人简介',
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

CREATE TABLE IF NOT EXISTS blogs (
    id         BIGINT       NOT NULL AUTO_INCREMENT COMMENT '博客主键',
    user_id    BIGINT       NOT NULL COMMENT '作者编号',
    title      VARCHAR(120) NOT NULL COMMENT '标题',
    summary    VARCHAR(255) NOT NULL DEFAULT '' COMMENT '摘要',
    content    MEDIUMTEXT   NOT NULL COMMENT 'Markdown 正文',
    tags       VARCHAR(255) NOT NULL DEFAULT '' COMMENT '标签，英文逗号分隔',
    view_count INT          NOT NULL DEFAULT 0 COMMENT '阅读量',
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
    updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最后修改时间',
    PRIMARY KEY (id),
    KEY idx_blogs_user_id (user_id),
    KEY idx_blogs_created_at (created_at),
    CONSTRAINT fk_blogs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='博客表';

CREATE TABLE IF NOT EXISTS comments (
    id         BIGINT       NOT NULL AUTO_INCREMENT COMMENT '评论主键',
    blog_id    BIGINT       NOT NULL COMMENT '所属博客',
    user_id    BIGINT       NOT NULL COMMENT '评论者',
    content    VARCHAR(500) NOT NULL COMMENT '评论内容',
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
    PRIMARY KEY (id),
    KEY idx_comments_blog_id (blog_id),
    KEY idx_comments_user_id (user_id),
    CONSTRAINT fk_comments_blog FOREIGN KEY (blog_id) REFERENCES blogs (id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评论表';