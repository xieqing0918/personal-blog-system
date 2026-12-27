package com.xiechangqing.blog.controller;

import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.service.CommentService;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@WebServlet("/api/comments/*")
public class CommentServlet extends BaseServlet {
    private static final Pattern ID_PATH = Pattern.compile("^/(\\d+)$");
    private final CommentService commentService = new CommentService();

    @Override
    protected Object handle(HttpServletRequest req, HttpServletResponse resp) throws Exception {
        requireMethod(req, "DELETE");
        Matcher matcher = ID_PATH.matcher(path(req));
        if (!matcher.matches()) {
            throw BizException.notFound("接口不存在");
        }
        commentService.delete(requireUserId(req), Long.parseLong(matcher.group(1)));
        return Boolean.TRUE;
    }
}