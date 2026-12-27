(function (window, $) {
    'use strict';

    var M = window.Moji;
    var state = { page: 1, size: 8, keyword: '' };

    function hydrateStaticIcons() {
        $('[data-icon]').each(function () {
            var name = $(this).data('icon');
            $(this).html(M.icon(name).replace(/^<span class="icon ">|<\/span>$/g, ''));
        });
    }

    function loadOverview() {
        M.apiRequest({ url: '/blogs/stats/overview' }).then(function (stats) {
            $('#statBlogs').text(M.formatNumber(stats.blogCount));
            $('#statAuthors').text(M.formatNumber(stats.authorCount));
            $('#statComments').text(M.formatNumber(stats.commentCount));
        }).catch(function () {
            $('#statBlogs, #statAuthors, #statComments').text('0');
        });
    }

    function showSkeletons() {
        $('#featuredBlog').html('<div class="skeleton skeleton-featured"></div>');
        var cards = '';
        for (var i = 0; i < 3; i++) {
            cards += '<div class="skeleton skeleton-card"></div>';
        }
        $('#blogGrid').html(cards);
        $('#emptyState').prop('hidden', true);
        $('#pagination').empty();
    }

    function renderFeatured(blog) {
        var theme = M.themeOf(blog.id);
        var avatarTone = M.avatarTone(blog.authorName);
        var reading = M.readingMinutes(blog.content || blog.summary || '');
        var idText = String(blog.id).padStart(2, '0');
        return ''
            + '<article class="featured-card theme-' + theme + '">'
            + '  <div class="featured-content">'
            + '    <div class="featured-kicker"><span class="featured-label">编辑推荐</span><span class="featured-date">' + M.formatDate(blog.createdAt, 'dash') + '</span></div>'
            + '    <h3><a href="detail.html?id=' + blog.id + '">' + M.escapeHtml(blog.title) + '</a></h3>'
            + '    <p class="featured-summary">' + M.escapeHtml(blog.summary) + '</p>'
            + '    <div class="tag-row">' + M.tagChips(blog.tags) + '</div>'
            + '    <div class="featured-footer">'
            + '      <div class="author-mini"><span class="avatar ' + avatarTone + '">' + M.escapeHtml(M.initialOf(blog.authorName)) + '</span><div><strong>' + M.escapeHtml(blog.authorName) + '</strong><span>' + M.formatDate(blog.createdAt) + ' 发布</span></div></div>'
            + '      <div class="featured-stats"><span>' + M.icon('eye') + M.formatNumber(blog.viewCount) + '</span><span>' + M.icon('comment') + M.formatNumber(blog.commentCount) + '</span></div>'
            + '      <a class="read-link" href="detail.html?id=' + blog.id + '">阅读全文 ' + M.icon('arrowRight') + '</a>'
            + '    </div>'
            + '  </div>'
            + '  <a class="featured-art" href="detail.html?id=' + blog.id + '" aria-label="阅读《' + M.escapeHtml(blog.title) + '》">'
            + '    <span class="featured-art-label">FEATURED STORY · 约 ' + reading + ' 分钟阅读</span>'
            + '    <span class="featured-art-quote">“</span>'
            + '    <span class="featured-big-index">' + idText + '</span>'
            + '    <span class="featured-art-read">READ ARTICLE →</span>'
            + '  </a>'
            + '</article>';
    }

    function renderCard(blog, index) {
        var theme = M.themeOf(blog.id + 1);
        var tags = (blog.tags || []).slice(0, 2);
        var tagHtml = tags.map(function (tag) {
            return '<span class="tag-chip">' + M.escapeHtml(tag) + '</span>';
        }).join('');
        var order = String(index + 2).padStart(2, '0');
        return ''
            + '<article class="blog-card theme-' + theme + '" style="animation-delay:' + (index * 55) + 'ms">'
            + '  <div class="card-cover">'
            + '    <div class="cover-top"><span class="cover-index">' + String(index + 1).padStart(2, '0') + '</span><div class="cover-tags">' + tagHtml + '</div></div>'
            + '    <span class="cover-word">INKNOTE · ' + order + '</span>'
            + '  </div>'
            + '  <div class="card-body">'
            + '    <h3><a href="detail.html?id=' + blog.id + '">' + M.escapeHtml(blog.title) + '</a></h3>'
            + '    <p class="card-summary">' + M.escapeHtml(blog.summary) + '</p>'
            + '    <div class="card-meta">'
            + '      <div class="card-meta-author"><span class="avatar avatar-sm ' + M.avatarTone(blog.authorName) + '">' + M.escapeHtml(M.initialOf(blog.authorName)) + '</span><strong>' + M.escapeHtml(blog.authorName) + '</strong></div>'
            + '      <span class="card-meta-stats">' + M.icon('eye') + M.formatNumber(blog.viewCount) + '</span>'
            + '      <span class="card-meta-stats">' + M.icon('comment') + M.formatNumber(blog.commentCount) + '</span>'
            + '      <span class="card-meta-date">' + M.formatDate(blog.createdAt, 'short') + '</span>'
            + '    </div>'
            + '  </div>'
            + '</article>';
    }

    function loadBlogs(page) {
        state.page = page || 1;
        showSkeletons();
        var keyword = state.keyword;
        var url = '/blogs?page=' + state.page + '&size=' + state.size + (keyword ? '&keyword=' + encodeURIComponent(keyword) : '');
        M.apiRequest({ url: url }).then(function (data) {
            var items = data.items || [];
            $('#resultMeta').html(keyword
                ? '找到 <strong>' + M.formatNumber(data.total) + '</strong> 篇与“' + M.escapeHtml(keyword) + '”相关的文章'
                : '共 <strong>' + M.formatNumber(data.total) + '</strong> 篇文章，持续更新中');
            if (!items.length) {
                $('#featuredBlog').empty();
                $('#blogGrid').empty();
                var emptyHtml = ''
                    + '<div class="empty-illustration">' + M.icon(keyword ? 'search' : 'file') + '</div>'
                    + '<h3>' + (keyword ? '没有找到相关文章' : '这里还没有文章') + '</h3>'
                    + '<p>' + (keyword ? '换一个关键词试试，或者清空搜索看看全部文章。' : '成为第一个写下故事的人，让这里从你的第一篇文章开始。') + '</p>'
                    + '<button type="button" class="btn ' + (keyword ? 'btn-ghost' : 'btn-accent') + '" id="emptyAction">' + (keyword ? '清空搜索' : '去写第一篇博客') + '</button>';
                $('#emptyState').html(emptyHtml).prop('hidden', false);
                $('#pagination').empty();
                $('#emptyAction').on('click', function () {
                    if (keyword) {
                        state.keyword = '';
                        $('#searchInput').val('');
                        loadBlogs(1);
                    } else {
                        window.location.href = 'editor.html';
                    }
                });
                return;
            }
            $('#emptyState').prop('hidden', true);
            $('#featuredBlog').html(renderFeatured(items[0]));
            var gridHtml = items.slice(1).map(function (blog, index) {
                return renderCard(blog, index);
            }).join('');
            $('#blogGrid').html(gridHtml);
            M.renderPagination('#pagination', data, function (targetPage) {
                loadBlogs(targetPage);
                $('html, body').animate({ scrollTop: Math.max($('#blogList').offset().top - 90, 0) }, 380);
            });
        }).catch(function (err) {
            $('#featuredBlog').empty();
            $('#blogGrid').html('<div style="grid-column:1/-1">' + M.errorBlock('文章加载失败', err.message || '请稍后重试') + '</div>');
            $('#resultMeta').text('加载失败');
            $('#emptyState').prop('hidden', true);
        });
    }

    $(function () {
        hydrateStaticIcons();
        state.keyword = (M.getQuery('keyword') || '').trim();
        if (state.keyword) {
            $('#searchInput').val(state.keyword);
        }
        M.initLayout('home');
        loadOverview();
        loadBlogs(1);

        $('#searchBtn').on('click', function () {
            state.keyword = ($('#searchInput').val() || '').trim();
            loadBlogs(1);
        });
        $('#searchInput').on('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                state.keyword = ($(this).val() || '').trim();
                loadBlogs(1);
            }
        });
    });
})(window, window.jQuery);