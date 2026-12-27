package com.xiechangqing.blog.dto;

import com.xiechangqing.blog.model.User;

import java.time.LocalDateTime;

public class UserVO {
    private Long id;
    private String username;
    private String nickname;
    private String bio;
    private LocalDateTime createdAt;

    public static UserVO from(User user) {
        if (user == null) {
            return null;
        }
        UserVO vo = new UserVO();
        vo.id = user.getId();
        vo.username = user.getUsername();
        vo.nickname = user.getNickname();
        vo.bio = user.getBio();
        vo.createdAt = user.getCreatedAt();
        return vo;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getNickname() {
        return nickname;
    }

    public String getBio() {
        return bio;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}