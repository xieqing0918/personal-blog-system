(function (window, $) {
    'use strict';

    var M = window.Moji;
    var state = { id: null, user: null, blog: null, comments: [] };

    function hydrateStaticIcons() {
        $('[data-icon]').each(function () {
            var name = $(this).data('icon');
            $(this).html(M.icon(name).replace(/^<span class="icon ">|<\/span>$/g, ''));
        });
    }

    function loginRedirectUrl() {
        return 'login.html?redirect=' + encodeURIComponent('detail.html?id=' + state.id);
    }

    function renderMarkdown(markdown) {
        var $content = $('#articleContent');
        $content.removeClass('markdown-body editormd-html-preview').empty();
        if (window.editormd && typeof window.editormd.markdownToHTML === 'function') {
            window.editormd.markdownToHTML('articleContent', {
                markdown: markdown || '',
                htmlDecode: false,
                gfm: true,
                toc: false,
                breaks: true,
                taskList: true,
                emoji: true,
                tex: true,
                flowChart: false,
                sequenceDiagram: false,
                previewCodeHighlight: true
            });
        } else {
            $content.text(markdown || '');
        }
        $content.addClass('article-content');
    }

    function renderOwnerActions() {
        var user = state.user;
        var blog = state.blog;
        if (!user || !blog || user.id !== blog.userId) {
            $('#ownerActions, #articleFooterActions').empty();
            return;
        }
        var topHtml = ''
            + '<a class="btn btn-ghost btn-sm" href="editor.html?id=' + blog.id + '">' + M.icon('edit') + '编辑博客</a>'
            + '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-blog">' + M.icon('trash') + '删除博客</button>';
        $('#ownerActions').html(topHtml);
        var bottomHtml = ''
            + '<button type="button" class="btn btn-ghost btn-sm" data-action="copy-link">' + M.icon('link') + '复制链接</button>'
            + '<a class="btn btn-ghost btn-sm" href="editor.html?id=' + blog.id + '">' + M.icon('edit') + '编辑</a>'
            + '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-blog">' + M.icon('trash') + '删除</button>';
        $('#articleFooterActions').html(bottomHtml);
    }

    function renderBlog(blog) {
        state.blog = blog;
        document.title = blog.title + ' · 墨记';
        $('#articleTags').html(M.tagChips(blog.tags));
        $('#articleTitle').text(blog.title);
        $('#articleSummary').text(blog.summary || '').toggle(!!blog.summary);
        $('#articleAvatar').attr('class', 'avatar avatar-lg ' + M.avatarTone(blog.authorName)).text(M.initialOf(blog.authorName));
        $('#articleAuthor').text(blog.authorName);
        $('#articleDate').text(M.formatDate(blog.createdAt, 'touch') + ' 发布');
        var words = M.countWords(blog.content);
        $('#articleWords').html(M.icon('file') + '约 ' + M.formatNumber(words) + ' 字');
        $('#articleReading').html(M.icon('clock') + '约 ' + M.readingMinutes(blog.content) + ' 分钟');
        $('#articleViews').html(M.icon('eye') + M.formatNumber(blog.viewCount) + ' 次阅读');
        renderMarkdown(blog.content);
        renderOwnerActions();
    }

    function showDetailError(message) {
        $('#articleTags, #articleSummary, .article-meta, .article-divider, #articleContent, #articleEnd').hide();
        $('#articleTitle').text('文章不见了');
        $('#articleError').html(M.errorBlock('无法打开这篇文章', message || '这篇文章可能已被删除') + '<div style="text-align:center"><a class="btn btn-accent" href="index.html">返回文章列表</a></div>').prop('hidden', false);
        $('#ownerActions').empty();
        $('#commentsSection').hide();
    }

    function renderComposer() {
        var user = state.user;
        if (!user) {
            $('#commentComposer').html(''
                + '<div class="composer-login"><p>登录后即可参与讨论，留下你的想法或补充。</p><a class="btn btn-ink btn-sm" href="' + loginRedirectUrl() + '">去登录</a></div>');
            return;
        }
        $('#commentComposer').html(''
            + '<div class="composer-box">'
            + '  <textarea id="commentInput" maxlength="500" placeholder="写下你的想法，和作者聊一聊…"></textarea>'
            + '  <div class="composer-foot"><span>已输入 <b id="commentLen">0</b> / 500 字</span><button type="button" class="btn btn-ink btn-sm" id="commentSubmit">发表留言</button></div>'
            + '</div>');
        $('#commentInput').on('input', function () {
            $('#commentLen').text(($(this).val() || '').length);
        });
        $('#commentSubmit').on('click', submitComment);
    }

    function renderComments() {
        var user = state.user;
        var blog = state.blog;
        var list = state.comments || [];
        $('#commentCount').text(list.length);
        if (!list.length) {
            $('#commentList').empty();
            $('#commentEmpty').prop('hidden', false);
            return;
        }
        $('#commentEmpty').prop('hidden', true);
        var html = list.map(function (comment, index) {
            var isBlogAuthor = blog && comment.userId === blog.userId;
            var canDelete = user && (user.id === comment.userId || user.id === blog.userId);
            return ''
                + '<div class="comment-item" style="animation-delay:' + (index * 35) + 'ms">'
                + '  <span class="avatar ' + M.avatarTone(comment.authorName) + '">' + M.escapeHtml(M.initialOf(comment.authorName)) + '</span>'
                + '  <div class="comment-main">'
                + '    <div class="comment-meta"><strong>' + M.escapeHtml(comment.authorName) + '</strong>' + (isBlogAuthor ? '<span class="author-badge">作者</span>' : '') + '<time>' + M.formatDateTime(comment.createdAt) + '</time></div>'
                + '    <p class="comment-text">' + M.escapeHtml(comment.content) + '</p>'
                + '  </div>'
                + (canDelete ? '<button type="button" class="comment-delete" data-id="' + comment.id + '">' + M.icon('trash') + '删除</button>' : '')
                + '</div>';
        }).join('');
        $('#commentList').html(html);
    }

    function loadComments() {
        return M.apiRequest({ url: '/blogs/' + state.id + '/comments?page=1&size=100' }).then(function (data) {
            state.comments = data.items || [];
            renderComments();
        }).catch(function (err) {
            $('#commentEmpty').text(err.message || '评论加载失败').prop('hidden', false);
        });
    }

    function submitComment() {
        var content = ($('#commentInput').val() || '').trim();
        if (!content) {
            M.showToast('先写点内容再发表吧', 'error');
            $('#commentInput').trigger('focus');
            return;
        }
        if (content.length > 500) {
            M.showToast('评论不能超过 500 个字符', 'error');
            return;
        }
        var $btn = $('#commentSubmit');
        $btn.prop('disabled', true).addClass('is-loading').text('发表中…');
        M.apiRequest({ url: '/blogs/' + state.id + '/comments', method: 'POST', data: { content: content } })
            .then(function () {
                $('#commentInput').val('');
                $('#commentLen').text('0');
                M.showToast('留言已发表', 'success');
                return loadComments();
            })
            .then(function () {
                $btn.prop('disabled', false).removeClass('is-loading').text('发表留言');
            })
            .catch(function (err) {
                M.showToast(err.message || '留言失败，请稍后重试', 'error');
                $btn.prop('disabled', false).removeClass('is-loading').text('发表留言');
                if (err.status === 401) {
                    window.setTimeout(function () { window.location.href = loginRedirectUrl(); }, 700);
                }
            });
    }

    function deleteComment(id, $btn) {
        M.showConfirm({
            title: '删除这条留言？',
            message: '删除后无法恢复，确定要删除这条留言吗？',
            confirmText: '删除留言',
            danger: true
        }).then(function (confirmed) {
            if (!confirmed) {
                return;
            }
            $btn.prop('disabled', true);
            M.apiRequest({ url: '/comments/' + id, method: 'DELETE' }).then(function () {
                M.showToast('留言已删除', 'success');
                return loadComments();
            }).catch(function (err) {
                $btn.prop('disabled', false);
                M.showToast(err.message || '删除失败，请稍后重试', 'error');
            });
        });
    }

    function deleteBlog() {
        M.showConfirm({
            title: '删除这篇博客？',
            message: '删除后文章和它下面的所有留言都会一起消失，且无法恢复。',
            confirmText: '确认删除',
            danger: true
        }).then(function (confirmed) {
            if (!confirmed) {
                return;
            }
            M.apiRequest({ url: '/blogs/' + state.id, method: 'DELETE' }).then(function () {
                M.showToast('博客已删除', 'success');
                window.setTimeout(function () { window.location.href = 'my-blogs.html'; }, 420);
            }).catch(function (err) {
                M.showToast(err.message || '删除失败，请稍后重试', 'error');
            });
        });
    }

    function copyLink() {
        var url = window.location.href;
        function done() { M.showToast('文章链接已复制', 'success'); }
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(done).catch(fallbackCopy);
        } else {
            fallbackCopy();
        }
        function fallbackCopy() {
            var input = document.createElement('textarea');
            input.value = url;
            input.style.position = 'fixed';
            input.style.opacity = '0';
            document.body.appendChild(input);
            input.select();
            try {
                document.execCommand('copy');
                done();
            } catch (e) {
                M.showToast('复制失败，请手动复制浏览器地址栏链接', 'error');
            }
            document.body.removeChild(input);
        }
    }

    function bindEvents() {
        $(document).on('click', '[data-action="delete-blog"]', deleteBlog);
        $(document).on('click', '[data-action="copy-link"]', copyLink);
        $(document).on('click', '.comment-delete', function () {
            deleteComment(Number($(this).data('id')), $(this));
        });
    }

    $(function () {
        hydrateStaticIcons();
        var rawId = M.getQuery('id');
        state.id = rawId && /^\d+$/.test(rawId) ? Number(rawId) : null;
        bindEvents();

        M.initLayout('home').then(function (user) {
            state.user = user;
            if (!state.id) {
                showDetailError('缺少文章编号，请从文章列表进入。');
                return;
            }
            $('#articleContent').html('<div style="padding:24px 0;color:var(--muted)">正在加载正文…</div>');
            Promise.all([
                M.apiRequest({ url: '/blogs/' + state.id }),
                M.apiRequest({ url: '/blogs/' + state.id + '/comments?page=1&size=100' })
            ]).then(function (results) {
                state.blog = results[0];
                state.comments = results[1].items || [];
                renderBlog(state.blog);
                renderComposer();
                renderComments();
            }).catch(function (err) {
                showDetailError(err.message || '这篇文章可能已被删除');
            });
        });
    });
})(window, window.jQuery);