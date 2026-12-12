# OI 刷题本

一个面向 OI 学习者的本地题库与知识点笔记应用。它把题目、代码、解题记录和知识点放在结构化 JSON 文件中，便于检索和维护；没有后端，也不会自动上传你的记录。

## 功能

- 按题号、标题、标签、来源和状态筛选题目
- 保存题解代码与 Markdown 笔记
- 维护知识点笔记并关联题目
- 使用可选的 Tampermonkey 脚本从洛谷或 Codeforces 页面生成题目 JSON

网页应用和油猴脚本分工不同：网页负责浏览、编辑和展示仓库中的题库；脚本负责在 OJ 页面辅助录入，生成 JSON 后由你复制到题库文件。脚本不会自动提交或上传数据。

## 本地运行

需要 Node.js 20 或更高版本。

```sh
cd oi-problem-book
npm ci
npm run dev
```

运行 `npm run build` 生成生产构建，运行 `npm run preview` 本地预览。

## 题库数据

- `src/data/problems.json`：题目数组，字段格式见 `src/data/schema/problem.schema.json`
- `src/data/knowledge.json`：知识点数组，字段格式见 `src/data/schema/knowledge.schema.json`
- `npm run validate:data`：校验字段、枚举值、重复 ID 和知识点关联的题号

在网页编辑页保存后会生成 JSON；复制结果并更新对应文件，再运行数据校验。贡献新条目时请先阅读仓库根目录的 [CONTRIBUTING.md](../CONTRIBUTING.md)。

## 油猴脚本

安装方式、支持页面和录入流程见 [`userscript/README.md`](userscript/README.md)。使用前请检查并手动编辑生成的数据；题目、代码和笔记仍由你自行保存进 JSON 文件。

## 数据与来源

题库以仓库中的 JSON 文件为准。使用 OJ 网站时遵守其服务条款并避免高频请求；应用本身不抓取题面、提交记录或登录信息。
