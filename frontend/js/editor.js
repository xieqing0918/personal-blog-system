(function (window, $) {
    'use strict';

    var M = window.Moji;
    var blogEditor = null;
    var currentUser = null;
    var editingId = null;
    var currentBlog = null;

    function hydrateStaticIcons() {
        $('[data-icon]').each(function () {
            var name = $(this).data('icon');
            $(this).html(M.icon(name).replace(/^<span class="icon ">|<\/span>$/g, ''));
        });
    }

    function getContent() {
        if (blogEditor) {
            try {
                return blogEditor.getMarkdown() || '';
            } catch (e) {
                // Editor.md 初始化尚未完成时内部编辑器还未就绪，先回退到隐藏域
            }
        }
        var $fallback = $('#fallbackContent');
        return $fallback.length ? ($fallback.val() || '') : ($('#blogContent').val() || '');
    }

    function updateCounts() {
        var markdown = getContent();
        var words = M.countWords(markdown);
        $('#contentCount').text(M.formatNumber(words));
        $('#sideWords').text(M.formatNumber(words));
        $('#sideReading').text(M.readingMinutes(markdown) + ' 分钟');
    }

    function useFallbackEditor(content) {
        $('#markdownEditor').html('<textarea id="fallbackContent" style="display:block;width:100%;min-height:480px;padding:18px;border:0;outline:0;resize:vertical;font-family:var(--mono);font-size:14px;line-height:1.75;background:#fff;" placeholder="在这里开始写作……支持 Markdown 语法"></textarea>');
        $('#fallbackContent').val(content || '').on('input', updateCounts);
        M.showToast('Editor.md 资源加载失败，已切换为纯文本编辑模式', 'info');
    }

    function initEditor(content) {
        $('#blogContent').val(content || '');
        if (!window.editormd) {
            useFallbackEditor(content);
            updateCounts();
            return;
        }
        var editor = window.editormd('markdownEditor', {
            width: '100%',
            height: 580,
            path: 'https://cdn.jsdelivr.net/npm/editor.md@1.5.0/lib/',
            theme: 'default',
            previewTheme: 'default',
            editorTheme: 'base16-light',
            codeFold: true,
            syncScrolling: 'single',
            saveHTMLToTextarea: false,
            searchReplace: true,
            watch: true,
            htmlDecode: false,
            toolbarIcons: ['bold', 'del', 'italic', 'quote', 'h1', 'h2', 'h3', 'h4', 'list-ul', 'list-ol', 'hr', 'link', 'code', 'code-block', 'table', 'emoji', 'preview', 'fullscreen', 'clear', 'search'],
            toolbarAutoFixed: false,
            previewCodeHighlight: true,
            taskList: true,
            tocm: true,
            tex: false,
            flowChart: false,
            sequenceDiagram: false,
            dialogLockScreen: false,
            dialogShowMask: false,
            dialogDraggable: false,
            placeholder: '在这里开始写作……支持 Markdown 语法',
            onchange: function () {
                window.setTimeout(updateCounts, 0);
            },
            onload: function () {
                window.setTimeout(updateCounts, 0);
            }
        });
        blogEditor = editor;
        window.blogEditor = editor;
        window.setTimeout(updateCounts, 60);
    }

    function setPublishLoading(loading) {
        var $btn = $('#publishBtn');
        var defaultText = editingId ? '保存修改' : '发布博客';
        $btn.prop('disabled', loading).toggleClass('is-loading', loading).text(loading ? (editingId ? '正在保存…' : '正在发布…') : defaultText);
    }

    function updateSide() {
        $('#titleCount').text(($('#blogTitle').val() || '').length);
        $('#summaryCount').text(($('#blogSummary').val() || '').length);
        updateCounts();
    }

    function appendTag(tag) {
        var raw = ($('#blogTags').val() || '').trim();
        var existing = raw ? raw.split(/[,，、;；]+/).map(function (item) { return item.trim(); }).filter(Boolean) : [];
        var lower = existing.map(function (item) { return item.toLowerCase(); });
        if (lower.indexOf(tag.toLowerCase()) !== -1) {
            M.showToast('标签“' + tag + '”已经添加过了', 'info');
            return;
        }
        if (existing.length >= 5) {
            M.showToast('最多添加 5 个标签', 'error');
            return;
        }
        existing.push(tag);
        $('#blogTags').val(existing.join(', '));
    }

    function publish() {
        if (!currentUser) {
            M.requireLogin('editor.html' + (editingId ? '?id=' + editingId : ''));
            return;
        }
        var title = ($('#blogTitle').val() || '').trim();
        var summary = ($('#blogSummary').val() || '').trim();
        var tags = ($('#blogTags').val() || '').trim();
        var content = getContent().trim();

        if (title.length < 2 || title.length > 80) {
            M.showToast('标题长度需要为 2~80 个字符', 'error');
            $('#blogTitle').trigger('focus');
            return;
        }
        if (content.length < 10) {
            M.showToast('正文至少需要 10 个字符', 'error');
            return;
        }
        if (content.length > 50000) {
            M.showToast('正文不能超过 50000 个字符', 'error');
            return;
        }
        if (summary.length > 200) {
            M.showToast('摘要不能超过 200 个字符', 'error');
            $('#blogSummary').trigger('focus');
            return;
        }

        setPublishLoading(true);
        var payload = { title: title, summary: summary, content: content, tags: tags };
        var request = editingId
            ? M.apiRequest({ url: '/blogs/' + editingId, method: 'PUT', data: payload })
            : M.apiRequest({ url: '/blogs', method: 'POST', data: payload });

        request.then(function (saved) {
            M.showToast(editingId ? '修改已保存' : '博客发布成功', 'success');
            window.setTimeout(function () {
                window.location.href = 'detail.html?id=' + saved.id;
            }, 320);
        }).catch(function (err) {
            M.showToast(err.message || '保存失败，请稍后重试', 'error');
            setPublishLoading(false);
            if (err.status === 401) {
                window.setTimeout(function () {
                    window.location.href = 'login.html?redirect=' + encodeURIComponent('editor.html' + (editingId ? '?id=' + editingId : ''));
                }, 700);
            }
        });
    }

    function bindEvents() {
        $('#blogTitle, #blogSummary').on('input', updateSide);
        $('.tag-suggestions').on('click', 'button', function () {
            appendTag($(this).data('tag'));
        });
        $('#publishBtn').on('click', publish);
        $('#cancelEditBtn').on('click', function () {
            window.location.href = editingId ? 'detail.html?id=' + editingId : 'my-blogs.html';
        });
        $('#blogForm').on('submit', function (e) {
            e.preventDefault();
            publish();
        });
    }

    function enterEditMode(blog) {
        editingId = blog.id;
        currentBlog = blog;
        document.title = '编辑博客 · 墨记';
        $('#editorEyebrow').text('EDIT STORY');
        $('#editorHeading').text('编辑博客');
        $('#publishBtn').text('保存修改');
        $('#cancelEditBtn').prop('hidden', false);
        $('#blogTitle').val(blog.title);
        $('#blogSummary').val(blog.summary || '');
        $('#blogTags').val((blog.tags || []).join(', '));
        initEditor(blog.content || '');
        updateSide();
    }

    $(function () {
        hydrateStaticIcons();
        var rawId = M.getQuery('id');
        var parsedId = rawId && /^\d+$/.test(rawId) ? Number(rawId) : null;
        if (rawId && !parsedId) {
            M.showToast('文章编号不正确', 'error');
        }

        M.initLayout('write').then(function (user) {
            currentUser = user;
            if (!user) {
                var target = 'editor.html' + (parsedId ? '?id=' + parsedId : '');
                window.location.replace('login.html?redirect=' + encodeURIComponent(target));
                return;
            }
            $('#sideAuthor').text(user.nickname);
            bindEvents();

            if (!parsedId) {
                initEditor('');
                updateSide();
                return;
            }

            $('#markdownEditor').html('<div style="padding:60px;text-align:center;color:var(--muted)">正在加载文章内容…</div>');
            M.apiRequest({ url: '/blogs/' + parsedId }).then(function (blog) {
                if (blog.userId !== user.id) {
                    M.showToast('只能编辑自己发布的博客', 'error');
                    window.setTimeout(function () { window.location.href = 'detail.html?id=' + parsedId; }, 800);
                    return;
                }
                $('#markdownEditor').empty().append('<textarea id="blogContent" style="display:none;"></textarea>');
                enterEditMode(blog);
            }).catch(function (err) {
                $('#markdownEditor').html(M.errorBlock('文章加载失败', err.message || '这篇文章可能已被删除'));
                $('#publishBtn').prop('disabled', true);
            });
        });
    });
})(window, window.jQuery);