package com.xiechangqing.blog.util;

import com.xiechangqing.blog.exception.BizException;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpSession;

public final class SessionUtil {
    public static final String USER_ID = "LOGIN_USER_ID";

    private SessionUtil() {
    }

    public static Long currentUserId(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session == null) {
            return null;
        }
        Object value = session.getAttribute(USER_ID);
        if (value instanceof Long) {
            return (Long) value;
        }
        if (value instanceof Number) {
            return ((Number) value).longValue();
        }
        return null;
    }

    public static Long requireUserId(HttpServletRequest req) {
        Long userId = currentUserId(req);
        if (userId == null) {
            throw BizException.unauthorized("请先登录后再操作");
        }
        return userId;
    }
}