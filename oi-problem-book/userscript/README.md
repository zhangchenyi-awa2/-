# 🚀 OI 题库一键录入油猴脚本

`oi-importer.user.js` — 配合本 Vue 刷题展示网站使用的 Tampermonkey 脚本。

## 安装
1. 浏览器装好 Tampermonkey 扩展；
2. 扩展面板 →「添加新脚本」→ 全选粘贴 `oi-importer.user.js` 内容 → Ctrl+S 保存。

## 生效页面（@match）
| 站点 | 页面 | URL |
|---|---|---|
| 洛谷 | 题目页 | `https://www.luogu.com.cn/problem/*` |
| 洛谷 | 提交记录页 | `https://www.luogu.com.cn/record/*` |
| CF | 题目页 | `codeforces.com/problemset/problem/*`、`contest/*/problem/*` |
| CF | 提交页 | `contest/*/submission*`、`submissions/*` |

## 使用流程
1. 打开题目页（或带代码的提交详情页），右上角出现 **🚀 存入我的题库** 渐变按钮；
2. 点击后自动解析 DOM：
   - **洛谷**：题号/标题（`h1.title` + `.markup-title-pid`）、难度徽章（入门/普及+/提高/省选+/NOI）、标签（`a[href*="/problem-tag"]`）、提交状态（通过→AC / 答案错误→WA / 超时→TLE）、`pre` 中的 C++ 源码；
   - **CF**：`#legend .title`（生成如 `A (CF1)` 的 id）、`star-rating`/`problem-metas` 难度、`#tagBox a` 标签、verdict 状态、`pre.programmatic-content` 源码；
3. 模态框中所有字段**可编辑**（未抓到的难度/代码会黄色警告提示手动补），下方实时预览生成的 JSON；
4. 点 **「📋 一键复制 JSON」**（GM_setClipboard，失败自动降级 execCommand）；
5. 回到本地项目，把这段单条 JSON 对象粘贴进 `src/data/problems.json` 数组开头（同 id 则替换旧条目），刷新网站即可看到——也可以直接把内容贴到网站的「新增/编辑页」表单里走合并生成完整 JSON 的流程。

## 格式契约（已自动化验证 ✅）
脚本输出的字段顺序与 `src/data/problems.json` 严格一致：
```
id, title, source, difficulty, tags, status, code, notes
```
- `source`: `"洛谷"` / `"Codeforces"`
- `status`: `"AC"` / `"WA"` / `"TLE"` / `"未做"`
- `notes`: Markdown，自动预填 `> 来源链接：<url>`，可自行追加对拍/踩坑笔记
- 缩进 2 空格、中文不转义，与 Vue 端 `store.dumpJson()` 输出一致

## 备注
- 洛谷是 Vue SPA，脚本内置 2s 轻量守护，路由切换后按钮丢失会自动重注入；
- 也可通过 Tampermonkey 菜单命令「🚀 立即抓取并弹出 JSON」触发；
- 按 `Esc` / 点遮罩关闭弹窗；选择器若因改版失效，弹窗内全部支持手动修正，不影响录入。
