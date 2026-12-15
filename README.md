# 数知学伴 · 教师界面预览版

这是一个可单独上传到新 GitHub 仓库的静态 UI 演示站。它沿用项目现有 Vue 页面和导航，包含学生端、教师/管理端界面及预设演示内容，不需要安装或启动 Flask 后端。

## 在老师电脑上预览

登录页提供预设演示账号：

- 用户名：`teacher`
- 密码：`Preview123!`

演示登录只是在浏览器内显示页面，不是账号安全机制。页面中的示例学生、课程、会话和研究记录都是虚构的演示内容。

## 上传到新 GitHub 仓库并发布网址

1. 在 GitHub 新建一个仓库，例如 `math-companion-preview`。建议设为 **Public**，老师无需登录 GitHub 即可打开 Pages 网站。
2. 把本文件夹 `ui-preview` **里面的所有文件和文件夹**上传到新仓库根目录。上传后根目录应直接看到 `package.json`、`src`、`public` 和 `.github`；不要再多套一层 `ui-preview` 文件夹。
3. 仓库选择 **Settings → Pages**，在 **Build and deployment → Source** 中选择 **GitHub Actions**。
4. 打开 **Actions**，等待 `Build and deploy UI preview` 运行成功。
5. 成功后网址是 `https://你的GitHub用户名.github.io/仓库名/`。把这个网址发给老师即可。

每次向 `main` 分支更新文件，GitHub Actions 会自动重新构建和发布。第一次发布通常需要几分钟。

## 本地运行预览

需要 Node.js 22 或更新版本。在本文件夹打开终端：

```bash
npm ci
npm run dev
```

终端会显示本地网址。生产静态文件可用 `npm run build` 生成在 `dist/`。

## 预览范围

- 页面内容、导航、版式和表单控件用于展示原系统 UI。
- 登录凭据写在公开前端代码中，仅用来进入演示页面；任何人都可以查看网页源代码，因此不要复用真实账号密码。
- 当前不会调用真实 API、大模型、数据库或文件服务；按钮和表单操作不产生真实业务记录。
- 教师打开页面无需安装 Node.js；Node.js 只用于本地开发或 GitHub Actions 构建。
- 静态预览不包含真实认证、权限保护或敏感数据，不适合存放真实学生信息。
