package com.xiechangqing.blog.controller;

import com.xiechangqing.blog.dto.Requests.BlogRequest;
import com.xiechangqing.blog.dto.Requests.CommentRequest;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.service.BlogService;
import com.xiechangqing.blog.service.CommentService;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@WebServlet("/api/blogs/*")
public class BlogServlet extends BaseServlet {
    private static final Pattern ID_PATH = Pattern.compile("^/(\\d+)$");
    private static final Pattern COMMENTS_PATH = Pattern.compile("^/(\\d+)/comments$");

    private final BlogService blogService = new BlogService();
    private final CommentService commentService = new CommentService();

    @Override
    protected Object handle(HttpServletRequest req, HttpServletResponse resp) throws Exception {
        String path = path(req);
        String method = req.getMethod();

        if ("/stats/overview".equals(path)) {
            requireMethod(req, "GET");
            return blogService.overview();
        }
        if ("/stats/mine".equals(path)) {
            requireMethod(req, "GET");
            return blogService.myStats(requireUserId(req));
        }
        if ("/mine".equals(path)) {
            requireMethod(req, "GET");
            return blogService.listMine(requireUserId(req), intParam(req, "page", 1), intParam(req, "size", 6));
        }

        Matcher commentsMatcher = COMMENTS_PATH.matcher(path);
        if (commentsMatcher.matches()) {
            long blogId = Long.parseLong(commentsMatcher.group(1));
            if ("GET".equalsIgnoreCase(method)) {
                return commentService.list(blogId, intParam(req, "page", 1), intParam(req, "size", 50));
            }
            if ("POST".equalsIgnoreCase(method)) {
                long userId = requireUserId(req);
                CommentRequest body = readBody(req, CommentRequest.class);
                return commentService.add(userId, blogId, body.getContent());
            }
            throw BizException.methodNotAllowed("该接口不支持 " + method + " 请求");
        }

        Matcher idMatcher = ID_PATH.matcher(path);
        if (idMatcher.matches()) {
            long blogId = Long.parseLong(idMatcher.group(1));
            if ("GET".equalsIgnoreCase(method)) {
                return blogService.detail(blogId);
            }
            if ("PUT".equalsIgnoreCase(method)) {
                long userId = requireUserId(req);
                BlogRequest body = readBody(req, BlogRequest.class);
                return blogService.update(userId, blogId, body);
            }
            if ("DELETE".equalsIgnoreCase(method)) {
                blogService.delete(requireUserId(req), blogId);
                return Boolean.TRUE;
            }
            throw BizException.methodNotAllowed("该接口不支持 " + method + " 请求");
        }

        if ("/".equals(path)) {
            if ("GET".equalsIgnoreCase(method)) {
                return blogService.list(
                        intParam(req, "page", 1),
                        intParam(req, "size", 8),
                        req.getParameter("keyword"),
                        longParam(req, "authorId")
                );
            }
            if ("POST".equalsIgnoreCase(method)) {
                long userId = requireUserId(req);
                BlogRequest body = readBody(req, BlogRequest.class);
                return blogService.create(userId, body);
            }
            throw BizException.methodNotAllowed("该接口不支持 " + method + " 请求");
        }

        throw BizException.notFound("接口不存在");
    }
}