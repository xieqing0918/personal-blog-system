package com.xiechangqing.blog.util;

import com.xiechangqing.blog.exception.BizException;

import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

public final class ValidationUtil {
    private static final int MAX_TAGS = 5;
    private static final int MAX_TAG_LENGTH = 16;
    private static final int AUTO_SUMMARY_LENGTH = 110;

    private ValidationUtil() {
    }

    public static String requireText(String value, String label, int min, int max) {
        if (value == null || value.trim().isEmpty()) {
            throw BizException.badRequest(label + "不能为空");
        }
        String cleaned = value.trim();
        int length = cleaned.length();
        if (length < min) {
            throw BizException.badRequest(label + "至少需要 " + min + " 个字符");
        }
        if (length > max) {
            throw BizException.badRequest(label + "不能超过 " + max + " 个字符");
        }
        return cleaned;
    }

    public static String optionalText(String value, String label, int max) {
        if (value == null) {
            return "";
        }
        String cleaned = value.trim();
        if (cleaned.length() > max) {
            throw BizException.badRequest(label + "不能超过 " + max + " 个字符");
        }
        return cleaned;
    }

    public static String normalizeTags(String raw) {
        if (raw == null || raw.trim().isEmpty()) {
            return "";
        }
        Set<String> tags = new LinkedHashSet<>();
        Set<String> seen = new LinkedHashSet<>();
        String[] parts = raw.split("[,，、;；\\n]+");
        for (String part : parts) {
            String tag = part.trim().replaceAll("^#+", "").replaceAll("\\s+", " ");
            if (tag.isEmpty()) {
                continue;
            }
            if (tag.length() > MAX_TAG_LENGTH) {
                throw BizException.badRequest("单个标签不能超过 " + MAX_TAG_LENGTH + " 个字符");
            }
            String key = tag.toLowerCase(Locale.ROOT);
            if (seen.add(key)) {
                tags.add(tag);
            }
        }
        if (tags.size() > MAX_TAGS) {
            throw BizException.badRequest("最多添加 " + MAX_TAGS + " 个标签");
        }
        return String.join(",", tags);
    }

    public static String buildSummary(String rawSummary, String markdown) {
        if (rawSummary != null && !rawSummary.trim().isEmpty()) {
            return optionalText(rawSummary, "摘要", 200);
        }
        String plain = stripMarkdown(markdown);
        if (plain.isEmpty()) {
            return "点击阅读全文，查看完整内容。";
        }
        if (plain.length() <= AUTO_SUMMARY_LENGTH) {
            return plain;
        }
        return plain.substring(0, AUTO_SUMMARY_LENGTH).trim() + "…";
    }

    public static String stripMarkdown(String markdown) {
        if (markdown == null) {
            return "";
        }
        String text = markdown;
        text = text.replaceAll("(?s)```.*?```", " ");
        text = text.replaceAll("(?s)~~~.*?~~~", " ");
        text = text.replaceAll("`([^`]*)`", "$1");
        text = text.replaceAll("!\\[[^\\]]*]\\([^)]*\\)", " ");
        text = text.replaceAll("\\[([^\\]]*)]\\([^)]*\\)", "$1");
        text = text.replaceAll("(?m)^\\s{0,3}#{1,6}\\s*", "");
        text = text.replaceAll("(?m)^\\s*>\\s?", "");
        text = text.replaceAll("(?m)^\\s*([-*+]|\\d+\\.)\\s+", "");
        text = text.replaceAll("(?m)^\\s*([-*_])\\s*(\\1\\s*){2,}$", " ");
        text = text.replaceAll("<[^>]+>", " ");
        text = text.replaceAll("[*_~|]", " ");
        text = text.replaceAll("\\s+", " ");
        return text.trim();
    }
}