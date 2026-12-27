(function (window, $) {
    'use strict';

    var API_BASE = window.BLOG_CONFIG.API_BASE;
    var AppState = { user: null, activeNav: 'home' };
    var THEMES = ['sage', 'clay', 'ochre', 'slate', 'plum'];

    var ICONS = {
        arrowRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
        arrowDown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
        search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
        edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>',
        trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/></svg>',
        eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
        comment: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/></svg>',
        clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
        pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>',
        logout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
        link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.5-1.5"/></svg>',
        plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
        file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>',
        check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
        alert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 17.5A1.8 1.8 0 0 0 4 20.2h16a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.9 1.9 0 0 0-3.4 0Z"/></svg>',
        chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
        back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
        close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
    };

    function icon(name, className) {
        return '<span class="icon ' + (className || '') + '">' + (ICONS[name] || '') + '</span>';
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function apiRequest(options) {
        var method = (options.method || 'GET').toUpperCase();
        var settings = {
            url: API_BASE + options.url,
            type: method,
            dataType: 'json',
            timeout: 15000,
            xhrFields: { withCredentials: true }
        };
        if (options.data !== undefined && options.data !== null) {
            settings.contentType = 'application/json; charset=UTF-8';
            settings.data = JSON.stringify(options.data);
        }
        return new Promise(function (resolve, reject) {
            $.ajax(settings)
                .done(function (res) {
                    if (res && res.code === 0) {
                        resolve(res.data);
                    } else {
                        reject({ message: (res && res.message) || '请求失败', code: res && res.code });
                    }
                })
                .fail(function (xhr) {
                    var body = xhr.responseJSON || {};
                    var message = body.message;
                    if (!message) {
                        message = xhr.status === 0
                            ? '无法连接后端服务，请确认 Tomcat 已启动'
                            : '请求失败（' + xhr.status + '），请稍后再试';
                    }
                    reject({ message: message, status: xhr.status, code: body.code });
                });
        });
    }

    function formatNumber(value) {
        var number = Number(value) || 0;
        return String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function parseDateTime(text) {
        if (!text) {
            return null;
        }
        var m = String(text).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
        if (!m) {
            return null;
        }
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0));
    }

    function pad(num) {
        return num < 10 ? '0' + num : String(num);
    }

    function formatDate(text, mode) {
        var d = parseDateTime(text);
        if (!d) {
            return '';
        }
        if (mode === 'short') {
            return pad(d.getMonth() + 1) + '月' + pad(d.getDate()) + '日';
        }
        if (mode === 'dash') {
            return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        }
        if (mode === 'touch') {
            return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
        }
        return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    }

    function toDateTimeLocalValue(text) {
        var d = parseDateTime(text);
        if (!d) {
            return '';
        }
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function getQuery(name) {
        return new URLSearchParams(window.location.search).get(name);
    }

    function initialOf(name) {
        var text = String(name || '墨').trim();
        return text ? text.charAt(0).toUpperCase() : '墨';
    }

    function avatarTone(name) {
        var tones = ['tone-sage', 'tone-clay', 'tone-ochre', 'tone-slate', 'tone-plum'];
        var sum = 0;
        String(name || '').split('').forEach(function (ch) {
            sum += ch.charCodeAt(0);
        });
        return tones[sum % tones.length];
    }

    function themeOf(id) {
        var n = Number(id) || 1;
        return THEMES[(n - 1) % THEMES.length];
    }

    function formatDateTime(text) {
        var d = parseDateTime(text);
        if (!d) {
            return '';
        }
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function sanitizeMarkdownForCount(markdown) {
        return String(markdown || '')
            .replace(/```[\s\S]*?```/g, ' ')
            .replace(/~~~[\s\S]*?~~~/g, ' ')
            .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
            .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
            .replace(/<[^>]+>/g, ' ')
            .replace(/[#>*_`~\-\[\]()!|]/g, ' ');
    }

    function countWords(markdown) {
        var text = sanitizeMarkdownForCount(markdown);
        var cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
        var latin = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
        return cjk + latin;
    }

    function readingMinutes(markdown) {
        return Math.max(1, Math.ceil(countWords(markdown) / 350));
    }

    function showToast(message, type) {
        var stack = document.getElementById('toastStack');
        if (!stack) {
            stack = document.createElement('div');
            stack.id = 'toastStack';
            stack.className = 'toast-stack';
            document.body.appendChild(stack);
        }
        var toast = document.createElement('div');
        toast.className = 'toast toast-' + (type || 'success');
        toast.innerHTML = '<span class="toast-dot"></span><span>' + escapeHtml(message) + '</span>';
        stack.appendChild(toast);
        window.setTimeout(function () {
            toast.classList.add('is-leaving');
            window.setTimeout(function () {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 260);
        }, 2800);
    }

    function showConfirm(options) {
        var opts = $.extend({ title: '确认操作', message: '', confirmText: '确认', cancelText: '取消', danger: true }, options || {});
        return new Promise(function (resolve) {
            var modal = document.getElementById('confirmModal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'confirmModal';
                modal.className = 'modal-backdrop';
                modal.innerHTML = ''
                    + '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">'
                    + '  <button class="modal-close" type="button" id="modalClose" aria-label="关闭">' + icon('close') + '</button>'
                    + '  <div class="modal-icon" id="modalIcon">' + icon('trash') + '</div>'
                    + '  <h3 id="modalTitle"></h3>'
                    + '  <p id="modalMessage"></p>'
                    + '  <div class="modal-actions">'
                    + '    <button class="btn btn-ghost" type="button" id="modalCancel"></button>'
                    + '    <button class="btn btn-danger" type="button" id="modalConfirm"></button>'
                    + '  </div>'
                    + '</div>';
                document.body.appendChild(modal);
            }
            var $modal = $(modal);
            $('#modalTitle', $modal).text(opts.title);
            $('#modalMessage', $modal).text(opts.message);
            $('#modalConfirm', $modal).text(opts.confirmText);
            $('#modalCancel', $modal).text(opts.cancelText);
            $('#modalIcon', $modal).html(icon(opts.danger ? 'trash' : 'check'));
            $('#modalConfirm', $modal).toggleClass('btn-danger', !!opts.danger).toggleClass('btn-accent', !opts.danger);

            function close(result) {
                $modal.removeClass('open');
                $('body').removeClass('modal-open');
                $('#modalConfirm', $modal).off('click', onConfirm);
                $('#modalCancel, #modalClose', $modal).off('click', onCancel);
                $modal.off('click', onBackdrop);
                $(document).off('keydown', onKey);
                resolve(result);
            }
            function onConfirm() { close(true); }
            function onCancel() { close(false); }
            function onBackdrop(e) { if (e.target === modal) { close(false); } }
            function onKey(e) { if (e.key === 'Escape') { close(false); } }

            $('#modalConfirm', $modal).on('click', onConfirm);
            $('#modalCancel, #modalClose', $modal).on('click', onCancel);
            $modal.on('click', onBackdrop);
            $(document).on('keydown', onKey);
            window.setTimeout(function () {
                $modal.addClass('open');
                $('body').addClass('modal-open');
                $('#modalCancel', $modal).trigger('focus');
            }, 10);
        });
    }

    function renderHeader(activeNav) {
        AppState.activeNav = activeNav || 'home';
        var $header = $('#siteHeader');
        if (!$header.length) {
            return;
        }
        var user = AppState.user;
        var links = [
            { key: 'home', href: 'index.html', label: '首页' },
            { key: 'mine', href: 'my-blogs.html', label: '我的博客' },
            { key: 'write', href: 'editor.html', label: '写博客', extra: 'nav-pill' }
        ];
        var navHtml = links.map(function (item) {
            return '<a href="' + item.href + '" class="' + (item.extra || '') + (AppState.activeNav === item.key ? ' active' : '') + '" data-nav="' + item.key + '">' + item.label + '</a>';
        }).join('');

        var actionsHtml;
        if (user) {
            actionsHtml = ''
                + '<a href="editor.html" class="btn btn-accent btn-sm header-write">' + icon('pen') + '开始写作</a>'
                + '<div class="user-menu">'
                + '  <button class="user-chip" id="userChip" type="button" aria-expanded="false">'
                + '    <span class="avatar avatar-sm ' + avatarTone(user.nickname) + '">' + escapeHtml(initialOf(user.nickname)) + '</span>'
                + '    <span class="user-chip-name">' + escapeHtml(user.nickname) + '</span>' + icon('chevron', 'icon-xs')
                + '  </button>'
                + '  <div class="user-dropdown" id="userDropdown">'
                + '    <div class="dropdown-head"><strong>' + escapeHtml(user.nickname) + '</strong><span>@' + escapeHtml(user.username) + '</span></div>'
                + '    <a href="my-blogs.html">' + icon('file') + '我的博客</a>'
                + '    <a href="editor.html">' + icon('edit') + '写新博客</a>'
                + '    <button type="button" id="logoutBtn">' + icon('logout') + '退出登录</button>'
                + '  </div>'
                + '</div>';
        } else {
            actionsHtml = ''
                + '<a href="login.html" class="btn btn-ghost btn-sm">登录</a>'
                + '<a href="login.html?tab=register" class="btn btn-ink btn-sm">注册账号</a>';
        }

        $header.addClass('site-header').html(''
            + '<div class="header-inner container">'
            + '  <a class="brand" href="index.html" aria-label="墨记首页"><span class="brand-seal">墨</span><span class="brand-text"><strong>墨记</strong><small>INKNOTE BLOG</small></span></a>'
            + '  <nav class="main-nav" aria-label="主导航">' + navHtml + '</nav>'
            + '  <div class="header-actions">' + actionsHtml + '</div>'
            + '  <button class="menu-toggle" id="menuToggle" type="button" aria-label="展开导航" aria-expanded="false"><span></span><span></span></button>'
            + '</div>');

        $header.removeClass('mobile-open');
        $('#menuToggle', $header).on('click', function () {
            var open = $header.toggleClass('mobile-open').hasClass('mobile-open');
            $(this).attr('aria-expanded', open ? 'true' : 'false');
        });
        $('#userChip', $header).on('click', function (e) {
            e.stopPropagation();
            var $menu = $('#userDropdown', $header);
            var open = $menu.toggleClass('open').hasClass('open');
            $(this).attr('aria-expanded', open ? 'true' : 'false');
        });
        $('#userDropdown', $header).on('click', function (e) { e.stopPropagation(); });
        $(document).off('click.headerDropdown').on('click.headerDropdown', function () {
            $('#userDropdown', $header).removeClass('open');
            $('#userChip', $header).attr('aria-expanded', 'false');
        });
        $('#logoutBtn', $header).on('click', function () {
            logout();
        });
    }

    function renderFooter() {
        var $footer = $('#siteFooter');
        if (!$footer.length) {
            return;
        }
        $footer.addClass('site-footer').html(''
            + '<div class="container footer-inner">'
            + '  <div class="footer-brand"><a class="brand brand-footer" href="index.html"><span class="brand-seal">墨</span><span class="brand-text"><strong>墨记</strong><small>INKNOTE BLOG</small></span></a><p>把思考写成文字，让成长有迹可循。</p></div>'
            + '  <div class="footer-col"><h4>快速导航</h4><a href="index.html">文章首页</a><a href="editor.html">写博客</a><a href="my-blogs.html">我的博客</a></div>'
            + '  <div class="footer-col"><h4>技术栈</h4><div class="tech-tags"><span>JDBC</span><span>Servlet</span><span>jQuery</span><span>Editor.md</span></div></div>'
            + '</div>'
            + '<div class="container footer-bottom"><span>© 2026 墨记 InkNote · 个人博客管理系统</span><span>Web 设计综合实践 · 谢昌清</span></div>');
    }

    async function logout() {
        try {
            await apiRequest({ url: '/auth/logout', method: 'POST' });
        } catch (e) {
            // 即使网络异常也清理本地展示状态
        }
        AppState.user = null;
        showToast('已退出登录', 'success');
        if (AppState.activeNav === 'mine' || AppState.activeNav === 'write') {
            window.setTimeout(function () { window.location.href = 'index.html'; }, 350);
        } else {
            renderHeader(AppState.activeNav);
        }
    }

    async function initLayout(activeNav) {
        AppState.user = null;
        renderHeader(activeNav);
        try {
            AppState.user = await apiRequest({ url: '/auth/me' });
        } catch (e) {
            AppState.user = null;
        }
        renderHeader(activeNav);
        renderFooter();
        return AppState.user;
    }

    function requireLogin(redirect) {
        if (AppState.user) {
            return true;
        }
        var target = redirect || (window.location.pathname.split('/').pop() + window.location.search);
        window.location.href = 'login.html?redirect=' + encodeURIComponent(target);
        return false;
    }

    function safeRedirectTarget(raw) {
        if (!raw || /^https?:/i.test(raw) || raw.indexOf('//') === 0) {
            return 'index.html';
        }
        return raw;
    }

    function renderPagination(selector, data, onChange) {
        var $el = $(selector);
        if (!$el.length) {
            return;
        }
        var totalPages = data.totalPages || 0;
        if (totalPages <= 1) {
            $el.html('<span class="pagination-single">已显示全部 ' + formatNumber(data.total || 0) + ' 篇文章</span>');
            return;
        }
        var page = data.page;
        var pages = [];
        var start = Math.max(1, page - 2);
        var end = Math.min(totalPages, page + 2);
        if (start > 1) {
            pages.push(1);
            if (start > 2) { pages.push('...'); }
        }
        for (var i = start; i <= end; i++) {
            pages.push(i);
        }
        if (end < totalPages) {
            if (end < totalPages - 1) { pages.push('...'); }
            pages.push(totalPages);
        }
        var html = '<button type="button" class="page-btn page-nav" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>';
        pages.forEach(function (item) {
            if (item === '...') {
                html += '<span class="page-ellipsis">…</span>';
            } else {
                html += '<button type="button" class="page-btn' + (item === page ? ' active' : '') + '" data-page="' + item + '">' + item + '</button>';
            }
        });
        html += '<button type="button" class="page-btn page-nav" data-page="' + (page + 1) + '"' + (page >= totalPages ? ' disabled' : '') + '>下一页</button>';
        $el.html(html);
        $el.off('click.pagination').on('click.pagination', '.page-btn', function () {
            var target = Number($(this).data('page'));
            if (!target || target === page || target < 1 || target > totalPages || $(this).is(':disabled')) {
                return;
            }
            onChange(target);
        });
    }

    function tagChips(tags, className) {
        if (!tags || !tags.length) {
            return '';
        }
        return tags.map(function (tag) {
            return '<span class="tag-chip ' + (className || '') + '">' + escapeHtml(tag) + '</span>';
        }).join('');
    }

    function errorBlock(title, message) {
        return '<div class="error-block"><div class="error-icon">' + icon('alert') + '</div><h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(message) + '</p></div>';
    }

    window.Moji = {
        API_BASE: API_BASE,
        AppState: AppState,
        THEMES: THEMES,
        icon: icon,
        escapeHtml: escapeHtml,
        apiRequest: apiRequest,
        formatNumber: formatNumber,
        formatDate: formatDate,
        formatDateTime: formatDateTime,
        toDateTimeLocalValue: toDateTimeLocalValue,
        getQuery: getQuery,
        initialOf: initialOf,
        avatarTone: avatarTone,
        themeOf: themeOf,
        countWords: countWords,
        readingMinutes: readingMinutes,
        showToast: showToast,
        showConfirm: showConfirm,
        initLayout: initLayout,
        requireLogin: requireLogin,
        safeRedirectTarget: safeRedirectTarget,
        renderPagination: renderPagination,
        tagChips: tagChips,
        errorBlock: errorBlock
    };
})(window, window.jQuery);