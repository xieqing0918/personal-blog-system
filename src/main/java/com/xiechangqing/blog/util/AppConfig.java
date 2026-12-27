package com.xiechangqing.blog.util;

import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Properties;
import java.util.stream.Collectors;

public final class AppConfig {
    private static final Properties PROPS = load();

    private AppConfig() {
    }

    private static Properties load() {
        Properties properties = new Properties();
        try (InputStream in = AppConfig.class.getClassLoader().getResourceAsStream("app.properties")) {
            if (in != null) {
                properties.load(in);
            }
        } catch (IOException e) {
            throw new IllegalStateException("无法读取 app.properties", e);
        }
        return properties;
    }

    public static List<String> corsAllowedOrigins() {
        String value = System.getenv("BLOG_CORS_ORIGINS");
        if (value == null || value.isBlank()) {
            value = PROPS.getProperty("cors.allowed.origins", "");
        }
        if (value.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(value.split(","))
                .map(String::trim)
                .filter(item -> !item.isEmpty())
                .collect(Collectors.toList());
    }
}