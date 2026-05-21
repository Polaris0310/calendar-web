# 日历记事本 - Web 版

Spring Boot 3 + PostgreSQL + JWT 登录 + 单页前端。支持多设备同步、用户登录、事项 CRUD、图片 / 链接 / 谷歌地图。

## 目录结构

```
calendar-web/
├── pom.xml
├── Dockerfile
├── .gitignore
├── README.md
└── src/main/
    ├── java/com/example/calendar/
    │   ├── CalendarApplication.java   # 启动类
    │   ├── model/                     # User, TodoItem 实体
    │   ├── repo/                      # JPA Repository
    │   ├── security/                  # JWT 工具、过滤器、Security 配置
    │   └── web/                       # AuthController, TodoController
    └── resources/
        ├── application.yml            # 配置（数据库 / JWT secret 从环境变量读）
        └── static/                    # 前端 HTML/CSS/JS
            ├── index.html
            ├── style.css
            └── app.js
```

## 本地开发（零配置）

默认用 H2 文件数据库，数据存在 `./data/`：

```bash
mvn spring-boot:run
```

浏览器打开 <http://localhost:8080>，注册一个账号即可使用。

## 部署到 Render（推荐，免费）

### 1. 把代码推到 GitHub

```bash
cd calendar-web
git init
git add .
git commit -m "init"
git remote add origin https://github.com/<你的用户名>/calendar-web.git
git push -u origin main
```

### 2. 在 Render 创建 PostgreSQL（免费）

1. 登录 <https://dashboard.render.com>
2. 点 **New → PostgreSQL**
3. 名字随便填，Plan 选 **Free**
4. 创建后进入数据库页面，复制 **Internal Database URL**（形如 `postgres://user:pass@host/dbname`）

### 3. 在 Render 创建 Web Service

1. **New → Web Service**
2. 关联你的 GitHub 仓库，选择刚才推送的项目
3. Runtime 选 **Docker**（Render 会读取 Dockerfile）
4. Plan 选 **Free**
5. 在 **Environment** 标签里添加以下环境变量：

| Key | Value | 说明 |
|---|---|---|
| `JDBC_DATABASE_URL` | `jdbc:postgresql://...` | 把上一步的 Internal URL 改成这个格式：把 `postgres://user:pass@host/db` 换成 `jdbc:postgresql://host/db`，并把用户名密码放到下面两项 |
| `JDBC_USER` | Postgres 用户名 | 从上一步 URL 里提取 |
| `JDBC_PASSWORD` | Postgres 密码 | 同上 |
| `JDBC_DRIVER` | `org.postgresql.Driver` | 固定 |
| `APP_JWT_SECRET` | 一串 32 位以上的随机字符串 | 例如 `openssl rand -base64 48` 的输出 |

> 提示：Render Postgres 的 URL 也可以直接用 `DATABASE_URL` 给 Render 注入，但 Spring 需要 JDBC 格式，所以我们用 `JDBC_DATABASE_URL` 这一组变量更直接。

6. 点 **Create Web Service**，等约 3-5 分钟构建完成
7. 拿到的 `xxx.onrender.com` 域名就是你的应用地址

### 4. 注意事项

- **免费 Web Service 15 分钟无访问会休眠**，下次访问需等 30 秒左右唤醒
- 想避免休眠：升级到 $7/月的 Starter 计划，或者用 [cron-job.org](https://cron-job.org) 等服务每 10 分钟 ping 一下你的域名
- 免费 Postgres 90 天后会过期，到时候要重建（这是 Render 免费层的限制；如果不希望被重置，可换 [Neon](https://neon.tech) 的 3GB 永久免费 Postgres）

## 用 Neon 做永久免费 Postgres（可选）

如果嫌 Render Postgres 90 天会过期，可以换 Neon：

1. <https://neon.tech> 注册，建一个免费项目
2. 在 Dashboard 拿到连接串：`postgresql://user:pass@ep-xxx.aws.neon.tech/dbname?sslmode=require`
3. 在 Render Web Service 的环境变量里：
   - `JDBC_DATABASE_URL` = `jdbc:postgresql://ep-xxx.aws.neon.tech/dbname?sslmode=require`
   - `JDBC_USER` = user
   - `JDBC_PASSWORD` = pass

## API 简要文档

所有 `/api/todos/*` 都需要在请求头加 `Authorization: Bearer <token>`。

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/register` | `{username,password}` -> `{token,username}` |
| POST | `/api/auth/login` | `{username,password}` -> `{token,username}` |
| GET | `/api/todos` | 列出当前用户所有事项；支持 `?start=YYYY-MM-DD&end=YYYY-MM-DD` |
| GET | `/api/todos/by-date/{yyyy-MM-dd}` | 单日事项 |
| POST | `/api/todos` | 新建 |
| PUT | `/api/todos/{id}` | 更新 |
| DELETE | `/api/todos/{id}` | 删除 |

## 数据安全提示

- JWT secret 必须**足够长且随机**，不要用默认值
- 上传图片以 base64 形式存数据库，单张限制 1MB（前端校验）
- 后端没有做严格的链接 / 地图位置 XSS 转义，自用没问题；如果要对外开放，建议加 URL 校验

## 修改 / 扩展建议

- 想加分享功能：给 TodoItem 加 `public` 字段，加一个 `/api/public/todos/{shareId}` 接口
- 想加提醒：用 `@Scheduled` 定时任务 + 邮件发送
- 想加图片上传到外部存储：用 Cloudinary（10GB 永久免费），后端集成 SDK，前端改成上传到 Cloudinary 拿 URL
