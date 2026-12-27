package com.xiechangqing.blog.util;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

public final class DBUtil {
    private static final Properties PROPS = load();
    private static final String DRIVER = resolve("blog.db.driver", "BLOG_DB_DRIVER", "db.driver");

    static {
        try {
            Class.forName(DRIVER);
        } catch (ClassNotFoundException e) {
            throw new ExceptionInInitializerError("找不到数据库驱动：" + DRIVER);
        }
    }

    private DBUtil() {
    }

    private static Properties load() {
        Properties properties = new Properties();
        try (InputStream in = DBUtil.class.getClassLoader().getResourceAsStream("db.properties")) {
            if (in != null) {
                properties.load(in);
            }
        } catch (IOException e) {
            throw new IllegalStateException("无法读取 db.properties", e);
        }
        return properties;
    }

    private static String resolve(String systemKey, String envKey, String propKey) {
        String value = System.getProperty(systemKey);
        if (value != null && !value.isBlank()) {
            return value.trim();
        }
        value = System.getenv(envKey);
        if (value != null && !value.isBlank()) {
            return value.trim();
        }
        return PROPS.getProperty(propKey, "").trim();
    }

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(
                resolve("blog.db.url", "BLOG_DB_URL", "db.url"),
                resolve("blog.db.username", "BLOG_DB_USERNAME", "db.username"),
                resolve("blog.db.password", "BLOG_DB_PASSWORD", "db.password")
        );
    }
}