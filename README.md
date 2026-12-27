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

```bash
mvn clean package
```

构建成功后生成 `target/blog-api.war`。运行测试：

```bash
mvn test
```

### 3. 部署到 Tomcat 9

将 `target/blog-api.war` 复制到 `Tomcat/webapps/`，启动 Tomcat。默认访问前缀：

```text
http://localhost:8080/blog-api/api
```

例如查看站点统计：

```bash
curl http://localhost:8080/blog-api/api/blogs/stats/overview
```

### 4. 启动前端

前端是纯静态页面，使用任意静态服务器在 **5500** 端口启动（与后端 CORS 白名单对应）：

```bash
cd frontend
python3 -m http.server 5500
```

浏览器打开 <http://localhost:5500/index.html>。

前端接口地址在 `frontend/js/config.js` 中，默认是：

```js
http://localhost:8080/blog-api/api
```

如果本机 Tomcat 改用了其他端口，可在浏览器控制台执行下面代码后刷新页面，或直接修改 `config.js`：

```js
localStorage.setItem('inknote_api_base', 'http://localhost:8080/blog-api/api');
```

如需增加其他前端来源，在 `src/main/resources/app.properties` 的 `cors.allowed.origins` 中追加，默认已放行 `localhost` 与 `127.0.0.1` 的任意端口。

## 演示账号

`sql/data.sql` 内置三个演示账号，密码均为 `123456`：

| 用户名 | 昵称 |
| --- | --- |
| `demo` | 谢昌清 |
| `linshen` | 林深 |
| `xiaoman` | 小满 |

## 接口说明

基础路径：`http://localhost:8080/blog-api/api`。统一响应格式：

```json
{ "code": 0, "message": "success", "data": {} }
```

异常响应返回对应 HTTP 状态码，响应体仍为 `code`、`message`、`data` 三个字段。需要登录的接口通过 Cookie 中的 `JSESSIONID` 识别会话。

### 认证

| 方法 | 路径 | 说明 | 登录 |
| --- | --- | --- | --- |
| POST | `/auth/register` | 注册并登录 `{username, nickname, password}` | 否 |
| POST | `/auth/login` | 登录 `{username, password}` | 否 |
| POST | `/auth/logout` | 退出登录 | 是 |
| GET | `/auth/me` | 获取当前登录用户 | 否（未登录返回 `null`） |

### 博客

| 方法 | 路径 | 说明 | 登录 |
| --- | --- | --- | --- |
| GET | `/blogs?page=1&size=8&keyword=&authorId=` | 博客列表、搜索与分页 | 否 |
| GET | `/blogs/{id}` | 博客详情（阅读量 +1） | 否 |
| POST | `/blogs` | 发布博客 `{title, content, summary, tags}` | 是 |
| PUT | `/blogs/{id}` | 修改自己发布的博客 | 是 |
| DELETE | `/blogs/{id}` | 删除自己发布的博客 | 是 |
| GET | `/blogs/mine?page=1&size=6` | 我发布的博客 | 是 |
| GET | `/blogs/stats/overview` | 站点统计（文章、作者、评论数） | 否 |
| GET | `/blogs/stats/mine` | 个人写作统计 | 是 |
| GET | `/blogs/{id}/comments` | 文章评论列表 | 否 |
| POST | `/blogs/{id}/comments` | 发表评论 `{content}` | 是 |
| DELETE | `/comments/{id}` | 删除自己的评论或自己博客下的评论 | 是 |

## 数据库设计

- `users`：用户表，密码保存为 `pbkdf2_sha256$迭代次数$盐$哈希`，不保存明文
- `blogs`：博客表，`user_id` 外键关联用户，正文保存 Markdown 原文，`tags` 用英文逗号分隔
- `comments`：评论表，`blog_id`、`user_id` 外键关联博客与用户，删除博客或用户时级联删除评论

## 说明

- 前端依赖 jQuery 与 Editor.md 通过 jsDelivr CDN 引入，首次打开需要联网。
- 前端使用 `$.ajax` 并开启 `xhrFields.withCredentials`，后端 `CorsFilter` 返回具体 `Origin` 与 `Access-Control-Allow-Credentials: true`，从而跨域携带 `JSESSIONID`。
- 实训报告与项目运行截图另行提交。