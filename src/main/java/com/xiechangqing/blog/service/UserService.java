package com.xiechangqing.blog.service;

import com.xiechangqing.blog.dao.UserDao;
import com.xiechangqing.blog.exception.BizException;
import com.xiechangqing.blog.model.User;
import com.xiechangqing.blog.util.DBUtil;
import com.xiechangqing.blog.util.PasswordUtil;
import com.xiechangqing.blog.util.ValidationUtil;

import java.sql.Connection;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.time.LocalDateTime;
import java.util.Locale;

public class UserService {
    private final UserDao userDao = new UserDao();

    public User register(String rawUsername, String rawNickname, String rawPassword) {
        String username = ValidationUtil.requireText(rawUsername, "用户名", 3, 20).toLowerCase(Locale.ROOT);
        if (!username.matches("^[a-z0-9_]{3,20}$")) {
            throw BizException.badRequest("用户名只能包含字母、数字和下划线，长度 3~20 位");
        }
        String nickname = ValidationUtil.requireText(rawNickname, "昵称", 2, 20);
        String password = validatePassword(rawPassword);

        User user = new User();
        user.setUsername(username);
        user.setNickname(nickname);
        user.setPasswordHash(PasswordUtil.hash(password));
        user.setBio("正在用文字记录思考与成长。");
        user.setCreatedAt(LocalDateTime.now());

        try (Connection conn = DBUtil.getConnection()) {
            if (userDao.findByUsername(conn, username).isPresent()) {
                throw BizException.conflict("该用户名已被注册，换一个试试");
            }
            long id = userDao.insert(conn, user);
            user.setId(id);
            return user;
        } catch (SQLIntegrityConstraintViolationException e) {
            throw BizException.conflict("该用户名已被注册，换一个试试");
        } catch (SQLException e) {
            throw new IllegalStateException("注册用户时数据库操作失败", e);
        }
    }

    public User login(String rawUsername, String rawPassword) {
        if (rawUsername == null || rawUsername.trim().isEmpty() || rawPassword == null || rawPassword.isEmpty()) {
            throw BizException.badRequest("请输入用户名和密码");
        }
        String username = rawUsername.trim().toLowerCase(Locale.ROOT);
        try (Connection conn = DBUtil.getConnection()) {
            User user = userDao.findByUsername(conn, username)
                    .orElseThrow(() -> BizException.unauthorized("用户名或密码错误"));
            if (!PasswordUtil.verify(rawPassword, user.getPasswordHash())) {
                throw BizException.unauthorized("用户名或密码错误");
            }
            return user;
        } catch (SQLException e) {
            throw new IllegalStateException("登录时数据库操作失败", e);
        }
    }

    public User getById(long id) {
        try (Connection conn = DBUtil.getConnection()) {
            return userDao.findById(conn, id)
                    .orElseThrow(() -> BizException.unauthorized("登录状态已失效，请重新登录"));
        } catch (SQLException e) {
            throw new IllegalStateException("查询用户时数据库操作失败", e);
        }
    }

    private String validatePassword(String rawPassword) {
        if (rawPassword == null || rawPassword.isEmpty()) {
            throw BizException.badRequest("密码不能为空");
        }
        if (rawPassword.length() < 6 || rawPassword.length() > 32) {
            throw BizException.badRequest("密码长度需要为 6~32 位");
        }
        return rawPassword;
    }
}