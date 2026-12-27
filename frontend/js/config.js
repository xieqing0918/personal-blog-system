(function (window) {
    var fallback = 'http://localhost:8080/blog-api/api';
    var override = null;
    try {
        override = window.localStorage.getItem('inknote_api_base');
    } catch (e) {
        override = null;
    }
    window.BLOG_CONFIG = Object.freeze({
        API_BASE: override || fallback
    });
})(window);