(function (window, $) {
    'use strict';

    var M = window.Moji;
    var extraIcons = {
        user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
        lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'
    };

    function hydrateIcons() {
        $('[data-icon]').each(function () {
            var name = $(this).data('icon');
            $(this).html(extraIcons[name] || M.icon(name).replace(/^<span class="icon ">|<\/span>$/g, ''));
        });
    }

    function switchTab(tab) {
        var isRegister = tab === 'register';
        $('.auth-tabs button').removeClass('active').filter('[data-tab="' + (isRegister ? 'register' : 'login') + '"]').addClass('active');
        $('#loginPane').prop('hidden', isRegister);
        $('#registerPane').prop('hidden', !isRegister);
        $('#loginError, #registerError').removeClass('show').text('');
    }

    function setError(selector, message) {
        var $el = $(selector);
        if (!message) {
            $el.removeClass('show').text('');
            return;
        }
        $el.text(message).addClass('show');
    }

    function setLoading($btn, loading, defaultText, loadingText) {
        $btn.prop('disabled', loading).toggleClass('is-loading', loading).text(loading ? loadingText : defaultText);
    }

    function redirectTarget() {
        var target = M.safeRedirectTarget(M.getQuery('redirect'));
        if (!target || target.indexOf('login.html') === 0) {
            return 'index.html';
        }
        return target;
    }

    $(function () {
        hydrateIcons();
        var initialTab = M.getQuery('tab') === 'register' ? 'register' : 'login';
        switchTab(initialTab);

        $('.auth-tabs button').on('click', function () {
            switchTab($(this).data('tab'));
        });
        $('[data-switch]').on('click', function () {
            switchTab($(this).data('switch'));
        });
        $('#fillDemo').on('click', function () {
            switchTab('login');
            $('#loginUsername').val('demo');
            $('#loginPassword').val('123456').trigger('focus');
        });

        $('#loginForm').on('submit', function (e) {
            e.preventDefault();
            var username = ($('#loginUsername').val() || '').trim();
            var password = $('#loginPassword').val() || '';
            if (!username || !password) {
                setError('#loginError', '请输入用户名和密码');
                return;
            }
            setError('#loginError', '');
            var $btn = $('#loginSubmit');
            setLoading($btn, true, '登录', '正在登录…');
            M.apiRequest({ url: '/auth/login', method: 'POST', data: { username: username, password: password } })
                .then(function (user) {
                    M.AppState.user = user;
                    M.showToast('欢迎回来，' + user.nickname, 'success');
                    window.setTimeout(function () { window.location.href = redirectTarget(); }, 320);
                })
                .catch(function (err) {
                    setError('#loginError', err.message || '登录失败，请稍后重试');
                    setLoading($btn, false, '登录', '正在登录…');
                });
        });

        $('#registerForm').on('submit', function (e) {
            e.preventDefault();
            var username = ($('#regUsername').val() || '').trim();
            var nickname = ($('#regNickname').val() || '').trim();
            var password = $('#regPassword').val() || '';
            var confirm = $('#regConfirm').val() || '';

            if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
                setError('#registerError', '用户名只能包含字母、数字和下划线，长度 3~20 位');
                return;
            }
            if (nickname.length < 2 || nickname.length > 20) {
                setError('#registerError', '昵称长度需要为 2~20 个字符');
                return;
            }
            if (password.length < 6 || password.length > 32) {
                setError('#registerError', '密码长度需要为 6~32 位');
                return;
            }
            if (password !== confirm) {
                setError('#registerError', '两次输入的密码不一致');
                return;
            }
            setError('#registerError', '');
            var $btn = $('#registerSubmit');
            setLoading($btn, true, '注册并登录', '正在创建账号…');
            M.apiRequest({ url: '/auth/register', method: 'POST', data: { username: username, nickname: nickname, password: password } })
                .then(function (user) {
                    M.AppState.user = user;
                    M.showToast('注册成功，欢迎加入墨记', 'success');
                    window.setTimeout(function () { window.location.href = redirectTarget(); }, 360);
                })
                .catch(function (err) {
                    setError('#registerError', err.message || '注册失败，请稍后重试');
                    setLoading($btn, false, '注册并登录', '正在创建账号…');
                });
        });

        $('#loginUsername, #loginPassword').on('input', function () { setError('#loginError', ''); });
        $('#regUsername, #regNickname, #regPassword, #regConfirm').on('input', function () { setError('#registerError', ''); });
    });
})(window, window.jQuery);