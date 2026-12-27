package com.xiechangqing.blog.controller;

import com.xiechangqing.blog.dto.Requests.LoginRequest;
import com.xiechangqing.blog.dto.Requests.RegisterRequest;
import com.xiechangqing.blog.dto.UserVO;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.model.User;
import com.xiechangqing.blog.service.UserService;
import com.xiechangqing.blog.util.SessionUtil;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

@WebServlet("/api/auth/*")
public class AuthServlet extends BaseServlet {
    private final UserService userService = new UserService();

    @Override
    protected Object handle(HttpServletRequest req, HttpServletResponse resp) throws Exception {
        String path = path(req);
        switch (path) {
            case "/register":
                requireMethod(req, "POST");
                RegisterRequest register = readBody(req, RegisterRequest.class);
                User newUser = userService.register(register.getUsername(), register.getNickname(), register.getPassword());
                startSession(req, newUser.getId());
                return UserVO.from(newUser);
            case "/login":
                requireMethod(req, "POST");
                LoginRequest login = readBody(req, LoginRequest.class);
                User user = userService.login(login.getUsername(), login.getPassword());
                startSession(req, user.getId());
                return UserVO.from(user);
            case "/logout":
                requireMethod(req, "POST");
                HttpSession session = req.getSession(false);
                if (session != null) {
                    session.invalidate();
                }
                return Boolean.TRUE;
            case "/me":
                requireMethod(req, "GET");
                Long userId = SessionUtil.currentUserId(req);
                if (userId == null) {
                    return null;
                }
                try {
                    return UserVO.from(userService.getById(userId));
                } catch (BizException e) {
                    HttpSession expired = req.getSession(false);
                    if (expired != null) {
                        expired.invalidate();
                    }
                    return null;
                }
            default:
                throw BizException.notFound("接口不存在");
        }
    }

    private void startSession(HttpServletRequest req, long userId) {
        HttpSession old = req.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        HttpSession session = req.getSession(true);
        session.setAttribute(SessionUtil.USER_ID, userId);
        session.setMaxInactiveInterval(30 * 60);
    }
}