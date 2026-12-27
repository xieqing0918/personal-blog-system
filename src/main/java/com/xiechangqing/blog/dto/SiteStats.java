package com.xiechangqing.blog.dto;

public class SiteStats {
    private long blogCount;
    private long authorCount;
    private long commentCount;

    public SiteStats(long blogCount, long authorCount, long commentCount) {
        this.blogCount = blogCount;
        this.authorCount = authorCount;
        this.commentCount = commentCount;
    }

    public long getBlogCount() {
        return blogCount;
    }

    public long getAuthorCount() {
        return authorCount;
    }

    public long getCommentCount() {
        return commentCount;
    }
}