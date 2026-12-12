# OI 刷题本

本目录包含 Vue + Vite 网页应用，以及可选的 OJ 题目录入油猴脚本。

网页从 `src/data/problems.json` 和 `src/data/knowledge.json` 读取题目、代码、笔记和知识点。编辑页会生成 JSON 文本供你手动复制回仓库；运行时不会将内容发送到服务器。

## 开发

需要 Node.js 20 或更高版本。

```sh
npm ci
npm run dev
```

## 检查和构建

```sh
npm run validate:data
npm run build
```

数据格式定义在 `src/data/schema/`。验证器还会检查重复 ID，以及知识点引用的题号是否存在。

## OJ 录入脚本

`userscript/oi-importer.user.js` 可在支持的洛谷和 Codeforces 页面生成单题 JSON，方便手动录入。网页应用负责整理和展示题库；脚本只负责辅助抓取当前页面上的题目信息，用户需要检查生成结果并手动保存。安装和使用说明见 [`userscript/README.md`](userscript/README.md)。

使用脚本时请遵守对应网站的服务条款。脚本不处理登录凭据，不会自动上传题库。
