# 词影笔记（VocabSnap）

上传背单词软件（墨墨 / 扇贝 / 不背单词 / 百词斩等）的选择题截图，自动识别四个中文选项对应的**形近词/易混词**，一键生成带音标、记忆技巧、例句的辨析笔记。

## ✨ 核心特性

- **极省 Token 且不累积**：手机本地自动压缩图片，每次识图都是独立单次请求（不带历史上下文），无论存多少笔记，单次消耗始终恒定。
- **多视觉模型自由切换**：内置 DeepSeek（`deepseek-flash`）、智谱（`glm-4v-flash`）、硅基流动（Qwen2.5-VL）、通义千问、豆包视觉、Google Gemini、OpenAI 及任意自定义接口。
- **支持批量上传**：一次选中多张截图，自动排队逐张生成笔记。
- **本地单词本**：搜索、收藏、今日筛选、**默写遮罩自测**、英文语音朗读、在线微调词条、一键复制 Markdown、JSON 备份与恢复。
- **安卓手机两种运行方式**：既可直接作为 PWA 添加到桌面永久免费使用，也可通过 GitHub Actions 云端自动打包 `.apk` 安装。

---

## 🚀 方式一：本地立即预览（电脑 / 同 Wi-Fi 安卓手机）

在 `vocab-snap-note` 目录打开终端运行：

```powershell
python -m http.server 8080 --directory www
```

- 电脑浏览器打开：`http://127.0.0.1:8080`
- 安卓手机（连同一 Wi-Fi）：打开 `http://<你电脑的局域网IP>:8080`

---

## 🌐 方式二：永久免费上线到手机（GitHub Pages PWA）

1. 在 GitHub 新建一个仓库（Public），把整个 `vocab-snap-note` 文件夹里的文件上传进去。
2. 在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 等待 1 分钟自动部署完成后，用安卓手机浏览器打开生成的 `https://<你的用户名>.github.io/<仓库名>/` 网址。
4. 点击浏览器菜单里的 **「添加到主屏幕」**，桌面就会出现独立图标，全屏运行、永久免费。

---

## 📦 方式三：云端自动打包安卓 `.apk`（无需装 Android Studio）

1. 将本仓库上传到 GitHub 后，进入仓库的 **Actions** 页面。
2. 找到 **Build Android APK** 工作流（会自动运行，也可点击 Run workflow 手动触发）。
3. 等约 3 分钟运行变绿后，在页面底部的 **Artifacts** 下载 `vocab-snap-note-android-apk`，解压得到 `app-debug.apk` 发到安卓手机安装即可。

---

## 🔑 免费 / 低成本视觉 API 推荐

- **智谱清言（国内直连）**：注册开放平台 `open.bigmodel.cn`，`glm-4v-flash` 提供免费额度。
- **硅基流动（国内直连）**：注册 `siliconflow.cn`，支持 `Qwen/Qwen2.5-VL-72B-Instruct` 等视觉模型。
- **Google Gemini**：在 Google AI Studio 申请 Key，`gemini-2.5-flash` 免费额度高、识图准确。
