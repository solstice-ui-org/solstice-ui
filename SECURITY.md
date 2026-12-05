# 安全策略（Security Policy）

## `/lab` 社区实验沙盒隔离机制

所有位于 `apps/web/public/labs/` 下的社区纯 HTML/JS 实验均按不可信客户端代码进行三层隔离：

- 通过 `<iframe sandbox="allow-scripts">` 渲染（严格禁止 `allow-same-origin`），全屏模式同样复用该沙盒壳页。
- 静态托管层通过 `_headers` 对 `/labs/*` 下发 `Content-Security-Policy: sandbox allow-scripts; default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self';`。
- CI 门禁拦截外部 CDN 脚本/样式引用，并强制单实验总大小不超过 5 MB。

## 漏洞反馈

如发现安全漏洞，请勿直接提交公开 Issue，请通过 GitHub 仓库的 **Security Advisories（Private Vulnerability Reporting）** 私密提交，以便维护者及时修复。
