(function (window, $) {
    'use strict';

    var M = window.Moji;
    var state = { user: null, page: 1, size: 6 };

    function hydrateStaticIcons() {
        $('[data-icon]').each(function () {
            var name = $(this).data('icon');
            $(this).html(M.icon(name).replace(/^<span class="icon ">|<\/span>$/g, ''));
        });
    }

    function renderProfile(user) {
        document.title = user.nickname + ' 的博客 · 墨记';
        $('#profileAvatar').attr('class', 'avatar avatar-xl ' + M.avatarTone(user.nickname)).text(M.initialOf(user.nickname));
        $('#profileName').text(user.nickname + ' 的博客');
        $('#profileBio').text(user.bio || '正在用文字记录思考与成长。');
    }

    function loadStats() {
        M.apiRequest({ url: '/blogs/stats/mine' }).then(function (stats) {
            $('#mineBlogs').text(M.formatNumber(stats.blogCount));
            $('#mineViews').text(M.formatNumber(stats.viewCount));
            $('#mineComments').text(M.formatNumber(stats.commentCount));
            $('#mineWords').text(M.formatNumber(stats.wordCount));
        }).catch(function (err) {
            if (err.status === 401) {
                M.requireLogin('my-blogs.html');
            }
        });
    }

    function showSkeleton() {
        var html = '<div class="skeleton" style="height:118px;border-radius:20px"></div>'
            + '<div class="skeleton" style="height:118px;border-radius:20px"></div>'
            + '<div class="skeleton" style="height:118px;border-radius:20px"></div>';
        $('#mineList').html(html);
        $('#mineEmpty').prop('hidden', true);
        $('#minePagination').empty();
    }

    function renderRow(blog, index) {
        var seq = (state.page - 1) * state.size + index + 1;
        var tags = (blog.tags || []).slice(0, 3).map(function (tag) {
            return '<span class="tag-chip">' + M.escapeHtml(tag) + '</span>';
        }).join('');
        return ''
            + '<article class="mine-row theme-' + M.themeOf(blog.id) + '" style="animation-delay:' + (index * 45) + 'ms">'
            + '  <div class="mine-index">' + String(seq).padStart(2, '0') + '</div>'
            + '  <div class="mine-main">'
            + '    <h3><a href="detail.html?id=' + blog.id + '">' + M.escapeHtml(blog.title) + '</a></h3>'
            + '    <p class="mine-summary">' + M.escapeHtml(blog.summary) + '</p>'
            + '    <div class="mine-meta">'
            +        (tags ? '<span class="mine-tags">' + tags + '</span>' : '')
            + '      <span>' + M.icon('clock') + M.formatDate(blog.createdAt, 'dash') + '</span>'
            + '      <span>' + M.icon('eye') + M.formatNumber(blog.viewCount) + ' 阅读</span>'
            + '      <span>' + M.icon('comment') + M.formatNumber(blog.commentCount) + ' 评论</span>'
            + '    </div>'
            + '  </div>'
            + '  <div class="mine-actions">'
            + '    <a class="btn btn-ghost btn-sm" href="detail.html?id=' + blog.id + '">查看</a>'
            + '    <a class="btn btn-ghost btn-sm" href="editor.html?id=' + blog.id + '">' + M.icon('edit') + '编辑</a>'
            + '    <button type="button" class="btn btn-danger-ghost btn-sm" data-delete-id="' + blog.id + '" data-title="' + M.escapeHtml(blog.title) + '">' + M.icon('trash') + '删除</button>'
            + '  </div>'
            + '</article>';
    }

    function loadList(page) {
        state.page = page || 1;
        showSkeleton();
        M.apiRequest({ url: '/blogs/mine?page=' + state.page + '&size=' + state.size }).then(function (data) {
            var items = data.items || [];
            $('#mineSub').text('共发布 ' + data.total + ' 篇文章 · 第 ' + data.page + ' / ' + Math.max(data.totalPages, 1) + ' 页');
            if (!items.length) {
                $('#mineList').empty();
                $('#mineEmpty').html(''
                    + '<div class="empty-illustration">' + M.icon('file') + '</div>'
                    + '<h3>还没有发布过博客</h3>'
                    + '<p>打开 Markdown 编辑器，把最近的思考、学习笔记或生活片段写下来吧。</p>'
                    + '<a href="editor.html" class="btn btn-accent">' + M.icon('pen') + '写第一篇博客</a>').prop('hidden', false);
                M.renderPagination('#minePagination', data, loadList);
                return;
            }
            $('#mineEmpty').prop('hidden', true);
            $('#mineList').html(items.map(renderRow).join(''));
            M.renderPagination('#minePagination', data, function (target) {
                loadList(target);
                $('html, body').animate({ scrollTop: Math.max($('.mine-content').offset().top - 94, 0) }, 360);
            });
        }).catch(function (err) {
            if (err.status === 401) {
                window.location.href = 'login.html?redirect=' + encodeURIComponent('my-blogs.html');
                return;
            }
            $('#mineList').html(M.errorBlock('文章列表加载失败', err.message || '请稍后重试'));
        });
    }

    function deleteBlog(id, title, $btn) {
        M.showConfirm({
            title: '删除这篇博客？',
            message: '《' + title + '》及其下的所有留言都会被永久删除，无法恢复。',
            confirmText: '确认删除',
            danger: true
        }).then(function (confirmed) {
            if (!confirmed) {
                return;
            }
            $btn.prop('disabled', true).addClass('is-loading');
            M.apiRequest({ url: '/blogs/' + id, method: 'DELETE' }).then(function () {
                M.showToast('博客已删除', 'success');
                var currentCount = $('#mineList .mine-row').length;
                var targetPage = (currentCount <= 1 && state.page > 1) ? state.page - 1 : state.page;
                loadList(targetPage);
                loadStats();
            }).catch(function (err) {
                M.showToast(err.message || '删除失败，请稍后重试', 'error');
                $btn.prop('disabled', false).removeClass('is-loading');
                if (err.status === 401) {
                    window.setTimeout(function () { window.location.href = 'login.html?redirect=' + encodeURIComponent('my-blogs.html'); }, 700);
                }
            });
        });
    }

    $(function () {
        hydrateStaticIcons();
        M.initLayout('mine').then(function (user) {
            if (!user) {
                window.location.replace('login.html?redirect=' + encodeURIComponent('my-blogs.html'));
                return;
            }
            state.user = user;
            renderProfile(user);
            loadStats();
            loadList(1);
            $('#mineList').on('click', '[data-delete-id]', function () {
                var $btn = $(this);
                deleteBlog(Number($btn.data('delete-id')), $btn.data('title'), $btn);
            });
        });
    });
})(window, window.jQuery);