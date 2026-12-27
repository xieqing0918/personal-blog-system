package com.xiechangqing.blog.controller;

import com.google.gson.JsonParseException;
import com.xiechangqing.blog.dto.ApiResponse;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.util.JsonUtil;
import com.xiechangqing.blog.util.SessionUtil;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

public abstract class BaseServlet extends HttpServlet {
    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setHeader("Cache-Control", "no-store");
        try {
            Object data = handle(req, resp);
            if (!resp.isCommitted()) {
                JsonUtil.writeJson(resp, HttpServletResponse.SC_OK, ApiResponse.ok(data));
            }
        } catch (BizException e) {
            JsonUtil.writeError(resp, e.getStatus(), e.getCode(), e.getMessage());
        } catch (JsonParseException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, 40001, "请求数据格式不正确");
        } catch (Exception e) {
            log("接口处理失败：" + req.getMethod() + " " + req.getRequestURI(), e);
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, 50000, "服务器开小差了，请稍后再试");
        }
    }

    protected abstract Object handle(HttpServletRequest req, HttpServletResponse resp) throws Exception;

    protected void requireMethod(HttpServletRequest req, String method) {
        if (!method.equalsIgnoreCase(req.getMethod())) {
            throw BizException.methodNotAllowed("该接口不支持 " + req.getMethod() + " 请求");
        }
    }

    protected String path(HttpServletRequest req) {
        String path = req.getPathInfo();
        return path == null || path.isEmpty() ? "/" : path;
    }

    protected int intParam(HttpServletRequest req, String name, int defaultValue) {
        String raw = req.getParameter(name);
        if (raw == null || raw.isBlank()) {
            return defaultValue;
        }
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw BizException.badRequest("参数 " + name + " 必须是整数");
        }
    }

    protected Long longParam(HttpServletRequest req, String name) {
        String raw = req.getParameter(name);
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(raw.trim());
        } catch (NumberFormatException e) {
            throw BizException.badRequest("参数 " + name + " 必须是整数");
        }
    }

    protected <T> T readBody(HttpServletRequest req, Class<T> type) throws IOException {
        StringBuilder sb = new StringBuilder();
        char[] buffer = new char[1024];
        int len;
        while ((len = req.getReader().read(buffer)) != -1) {
            sb.append(buffer, 0, len);
        }
        if (sb.toString().trim().isEmpty()) {
            throw BizException.badRequest("请求内容不能为空");
        }
        T body = JsonUtil.gson().fromJson(sb.toString(), type);
        if (body == null) {
            throw BizException.badRequest("请求内容不能为空");
        }
        return body;
    }

    protected long requireUserId(HttpServletRequest req) {
        return SessionUtil.requireUserId(req);
    }
}