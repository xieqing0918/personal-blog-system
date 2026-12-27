# 墨记 · 个人博客管理系统

基于 **原生 JDBC + Servlet + jQuery + Editor.md** 的前后端分离个人博客管理系统，不依赖 Spring、Vue 等框架，适合作为 JavaWeb 课程设计或实训项目。

## 功能

- 用户注册、登录、退出，基于 `HttpSession` 保持登录状态
- 博客列表：置顶推荐、分页、关键词搜索、按作者筛选、站点统计
- 博客详情：Markdown 渲染、代码高亮、阅读量统计、评论列表
- 写博客 / 编辑博客：Editor.md 实时预览、标签快捷选择、摘要自动提取、字数统计
- 我的博客：个人写作数据统计、自己发布文章的查看 / 编辑 / 删除
- 博客删除：前端二次确认，后端校验作者身份
- 评论：登录用户发表留言，评论者或博客作者可删除评论
- 统一 JSON 响应、CORS 跨域携带 Cookie、PBKDF2 密码加盐哈希

## 技术栈

| 层次 | 技术 |
| --- | --- |
| 数据库 | MySQL 8.0、原生 JDBC、`PreparedStatement` |
| 后端 | Java 11、Servlet 4.0（Tomcat 9）、Gson |
| 前端 | HTML5、CSS3、JavaScript、jQuery 3.7.1、Editor.md 1.5.0 |
| 构建与测试 | Maven 3.9、JUnit 5、H2（测试库） |

## 项目结构

```text
personal-blog-system/
├── pom.xml
├── sql/
│   ├── schema.sql                 # 建库建表
│   └── data.sql                   # 演示数据
├── src/
│   ├── main/
│   │   ├── java/com/xiechangqing/blog/
│   │   │   ├── controller/        # Servlet 控制层
│   │   │   ├── service/           # 业务逻辑层
│   │   │   ├── dao/               # JDBC 数据访问层
│   │   │   ├── model/             # 数据库实体
│   │   │   ├── dto/               # 请求、响应与视图对象
│   │   │   ├── filter/            # 编码、CORS 过滤器
│   │   │   ├── util/              # 数据库、JSON、密码、会话、校验工具
│   │   │   └── exception/         # 业务异常
│   │   ├── resources/             # db.properties、app.properties
│   │   └── webapp/                # web.xml、context.xml
│   └── test/                      # JUnit 5 服务层测试（H2 内存库）
└── frontend/
    ├── index.html                 # 首页文章列表
    ├── login.html                 # 登录 / 注册
    ├── editor.html                # 写博客 / 编辑
    ├── detail.html                # 文章详情与评论
    ├── my-blogs.html              # 我的博客管理
    ├── css/                       # style.css 入口 + 5 个样式分表
    └── js/                        # config.js、common.js 与各页面脚本
```

## 快速开始

### 1. 初始化数据库

在 MySQL 8.0 中依次执行：

```bash
mysql -u root -p < sql/schema.sql
mysql -u root -p < sql/data.sql
```

创建项目使用的数据库账号（与 `src/main/resources/db.properties` 保持一致）：

```sql
CREATE USER 'blog_user'@'localhost' IDENTIFIED BY 'blog123456';
GRANT ALL PRIVILEGES ON blog_db.* TO 'blog_user'@'localhost';
FLUSH PRIVILEGES;
```

如果需要使用其他账号，修改 `src/main/resources/db.properties` 中的 `db.username` 和 `db.password`，或通过 JVM 参数 / 环境变量（`BLOG_DB_URL`、`BLOG_DB_USERNAME`、`BLOG_DB_PASSWORD`）覆盖。

### 2. 构建后端

要求：JDK 11+、Maven 3.6+。

