package com.xiechangqing.blog.dto;

public class MyStats {
    private long blogCount;
    private long viewCount;
    private long commentCount;
    private long wordCount;

    public MyStats(long blogCount, long viewCount, long commentCount, long wordCount) {
        this.blogCount = blogCount;
        this.viewCount = viewCount;
        this.commentCount = commentCount;
        this.wordCount = wordCount;
    }

    public long getBlogCount() {
        return blogCount;
    }

    public long getViewCount() {
        return viewCount;
    }

    public long getCommentCount() {
        return commentCount;
    }

    public long getWordCount() {
        return wordCount;
    }
}