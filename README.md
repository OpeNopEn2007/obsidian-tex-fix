# TeX Fix

Obsidian 社区插件：在 Markdown 笔记中粘贴 LaTeX 时，把 `\( … \)` 转成行内 `$…$`，把 `\[ … \]` 转成独立的 `$$` 公式块，也提供整理整篇笔记中公式定界符的命令。

作者：OpenOpen

## 安装

发布到 Obsidian 社区目录后，在 Obsidian 打开「设置 → 第三方插件 → 社区插件 → 浏览」，搜索 **TeX Fix** 安装并启用。

也可以手动安装：把 `main.js`、`manifest.json` 放进目标库的 `.obsidian/plugins/tex-fix/`，重新加载 Obsidian 后在第三方插件中启用。

## 使用

- 在有公式的 Markdown 笔记里正常粘贴，插件会自动转换本次粘贴内容中的 `\( … \)` 和 `\[ … \]`。
- 整理旧笔记时，在编辑模式打开命令面板，搜索 `TeX Fix`，选择「转换当前笔记的公式定界符」。
- 行内代码、围栏代码块、已有的美元公式和未配对的标记保持原样。

## 权限与隐私

插件只在本地处理编辑器中的文本，不访问网络，不收集数据，也不需要额外账号。

## 开发

`main.js` 是手写源码，没有构建步骤。修改后把它和 `manifest.json` 复制到测试库的 `.obsidian/plugins/tex-fix/`，重新加载 Obsidian 即可验证。不要在主库中开发插件。

## 发布

仓库名为 `obsidian-tex-fix`，插件 ID 为 `tex-fix`。发布时创建与 `manifest.json` 中 `version` 相同的 GitHub Release，并附上 `main.js` 和 `manifest.json`。首次上架和后续管理通过 [Obsidian Community](https://community.obsidian.md) 的开发者面板完成。

## 许可

本项目使用 MIT License，详见 [LICENSE](LICENSE)。
