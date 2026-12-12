# 贡献指南

欢迎提交题目、知识点笔记和改进建议。请避免提交账号凭据、访问令牌或不应公开的个人数据；本仓库中的题库内容会公开。

## 添加或更新题目

编辑 `oi-problem-book/src/data/problems.json`，其中每一项对应一道题：

```json
{
  "id": "P3372",
  "title": "【模板】线段树 1",
  "source": "洛谷",
  "difficulty": "普及+/提高",
  "tags": ["线段树", "数据结构"],
  "status": "AC",
  "code": "",
  "notes": "记录思路、复杂度和容易出错的边界。"
}
```

`source` 可为 `洛谷` 或 `Codeforces`；`status` 可为 `AC`、`WA`、`TLE` 或 `未做`。`code` 和 `notes` 可以为空字符串。

## 添加或更新知识点

编辑 `oi-problem-book/src/data/knowledge.json`，每项包含 `id`、`title`、`category`、`tags`、`summary`、`content`、`relatedProblems`、`mastery` 和 `updatedAt`。`relatedProblems` 中的题号必须存在于题库；`mastery` 为 1 到 5 的整数；`updatedAt` 使用 `YYYY-MM-DD` 格式。

## 提交前检查

```sh
cd oi-problem-book
npm ci
npm run validate:data
npm run build
```

请保持 ID 唯一，笔记尽量记录自己的思路、复杂度和卡点，而不是复制完整题面。
