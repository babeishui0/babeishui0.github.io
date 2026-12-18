# Jing Zhang's Personal Homepage

线上地址：[https://babeishui0.github.io/](https://babeishui0.github.io/)  
互动主页（Juice Station）：[https://babeishui0.github.io/station/](https://babeishui0.github.io/station/)

## 核心目录结构

```text
.
├── _config.yml                  # 站点全局配置（头像、所在地、邮箱、Scholar、GitHub）
├── _data/
│   ├── home.yml                 # 【最常用】主页全部文案：About Me / News / Experience / Education / 顶栏导航
│   ├── interests.yml            # Juice Station / Academic View 展示的研究兴趣标签
│   └── navigation.yml           # 次级页面（/publications/、/year-archive/、/cv/）导航
├── _publications/               # 【最常用】所有论文（每篇一个 .md，自动同步到主页、Juice Station 和 Academic View）
├── _posts/                      # 博客 / 论文笔记（按 YYYY-MM-DD-title.md 命名）
├── _pages/
│   ├── home.html                # 主页模板（/）
│   ├── station.md               # Juice Station 入口页（/station/）
│   ├── academic.html            # Academic View 入口页（/academic/）
│   ├── publications.html        # 论文归档页（/publications/）
│   ├── year-archive.html        # 博客归档页（/year-archive/）
│   └── cv.md                    # 简历页（/cv/）
├── _layouts/
│   └── arcade.html              # Juice Station / Pocket / Academic View 布局
├── _includes/arcade/            # Juice Station 模块（含 profile.html、academic.html、bibtex.html 等）
├── assets/
│   ├── research/                # 主页样式、平滑滚动脚本与论文配图（figures/）
│   └── arcade/                  # Juice Station 样式、脚本与素材
└── output/pdf/Jing-Zhang-CV.pdf # 可下载的 PDF 简历
```

## 日常更新指南

### 1. 修改个人简介 / 新增 News / 更新经历或教育背景
直接编辑 `_data/home.yml`（支持 Markdown 语法）：
- **新增一条 News**：在 `news:` 最顶部增加 `date` 和 `text`。
- **更新实习 / 工作经历**：在 `experience:` 中添加一项；设 `current: true` 会自动显示 `💡 NOW!`，否则填写 `period`。
- **修改所在地 / 邮箱 / 社交链接**：编辑 `_config.yml` 中的 `author:` 字段。

### 2. 新增一篇论文
1. 将论文配图放入 `assets/research/figures/`（例如 `my-paper.png`）。
2. 在 `_publications/` 下新建一个 `.md` 文件（例如 `2027-NeurIPS-MyPaper.md`），参考如下模板：

```yaml
---
title: "MyPaper: Paper Full Title"
collection: publications
category: conferences
permalink: /publication/NeurIPS27-MyPaper.html
date: 2027-09-20
year: 2027
venue: "NeurIPS"
Authors: "**Jing Zhang**, Coauthor A, and Coauthor B"
doi: "10.xxxx/xxxxx"             # 可选：填写后自动生成 BibTeX 按钮
doiurl: "https://doi.org/..."    # 可选：显示 DOI 链接
paperurl: "https://..."          # 可选：显示 PDF 链接
codeurl: "https://github.com/..." # 可选：显示 Code 链接
figure:                          # 可选：论文预览图（点击可放大）
  file: "my-paper.png"
  width: 1600
  height: 900
  alt: "Figure caption"
---
## Abstract

这里写论文摘要正文……
```

保存并推送到 `master` 分支后，GitHub Pages 会自动构建，主页、Juice Station 和 Academic View 会同步更新。
