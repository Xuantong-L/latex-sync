# LaTeX Sync

[English](README.md) · [下载 v1.0.0](https://github.com/Xuantong-L/latex-sync/releases/tag/v1.0.0) · [打开示例源码](examples/glider.tex)

在右侧 PDF 中拖选一段文字，松开鼠标，左侧编辑器就会滚动到对应的 LaTeX 源码并高亮。PDF 保留选区，可以直接复制。重新拖选可更新高亮，单击空白处可清除。

![右侧 PDF 横跨两行的选区对应左侧第 25、26 行源码](images/glider.png)

## 安装

需要 **Orca 1.4.248 或更高版本**，以及本机安装的 TeX Live 或 MiKTeX。请装好文档需要的引擎、宏包和字体。完整版 TeX Live 包含 SyncTeX、latexmk、BibTeX 和 Biber。确保 Orca 能通过 PATH 找到相关工具，也可以在Orca 插件设置中的 **Extra TeX bin folder** 指定工具目录。使用插件无需执行 npm 安装。

在 Orca 插件设置中从 [GitHub 仓库](https://github.com/Xuantong-L/latex-sync) 安装，或在终端运行以下命令来指定版本。

```sh
orca plugin install Xuantong-L/latex-sync@v1.0.0
```

请核对 Orca 显示的来源、发布者和权限。确认信任后，再运行 Orca 针对当前文件打印的授权命令。也可以下载并解压 [发布包](https://github.com/Xuantong-L/latex-sync/releases/download/v1.0.0/latex-sync-1.0.0.zip)，保留文件夹结构，在上级目录执行 `orca plugin install ./latex-sync-1.0.0`。

## 试用分栏

1. 在 Orca 中打开可信项目，为一个 `.tex` 文件选择 **LaTeX Sync | Editor + PDF**。初次使用可打开 [纸飞机样稿](examples/glider.tex)。
2. 等待 **PDF up to date**。从“The wider wing”拖选到“blue marker.”，左侧应高亮两行源码。再从下一段的“horizontal distance”向左反向拖选，观察[高亮如何更新](images/ratio.png)。
3. 双击 PDF 可通过 SyncTeX 跳转。编辑器内按 **Ctrl+Alt+J** 可在 PDF 中找到光标位置，按 **Ctrl+Enter** 可重新编译。macOS 也支持用 Command 替代 Ctrl。
4. 齿轮菜单中的 **Source follows the PDF** 控制滚动跟随，**Highlight PDF selection in source** 控制选区高亮。默认停止输入 400 毫秒后自动编译，失败时可打开 **Log** 查看详情。

自动模式优先读取 `% !TeX program = lualatex` 一类的指令。导言区使用 fontspec、unicode-math 或 polyglossia 时自动选择 XeLaTeX，其余情况默认使用 pdfLaTeX。可在子文件开头用 `% !TeX root = ../main.tex` 指定主文件。插件优先使用 latexmk，也可以直接调用引擎及参考文献工具。请按项目需要安装 BibTeX 或 Biber。

## 匹配范围和局限

插件会结合 PDF 文字层、相邻文字和选区两端的 SyncTeX 位置，处理折行、连字和常见双栏布局。浅色虚线标记表示近似匹配。过短的重复文字、宏展开、公式、自动生成的参考文献和复杂的阅读顺序可能只能定位到附近行，或没有高亮。可尝试多选几个词，或使用双击定位。图片扫描件没有可选文字。一次选区最多覆盖五个已渲染页面，拖选只高亮当前源码文件。

## 权限与数据

**请只编译可信项目。** 插件使用可信 Node 工作进程，可按当前账户的权限读写文件和启动进程。下列权限控制 Orca 的宿主接口，无法隔离 TeX 或工作进程。

| Orca 权限 | 用途 |
| --- | --- |
| `workspace:read` | 获取工作区列表和当前上下文。若 Orca 未提供文件路径，插件可能检查其他可用本地工作区内的 TeX 文件来识别当前文档。 |
| `workspace:write` | 导航时请求 Orca 打开关联源码文件。高亮只改变编辑器显示。 |
| `settings:own` | 读取和保存本插件的偏好设置。 |

本地编译会使用编辑器中的内容，包括尚未保存的修改。构建文件和预览可能保留在系统缓存的 `orca-latex-sync` 目录及预览窗口的本地存储中。设置 **Output folder** 后，生成文件可能覆盖目标项目目录中的同名文件。

- 默认不主动开启不受限的 shell escape 或执行项目的 latexmkrc。TeX 发行版的默认配置、用户和系统配置仍可能执行命令。
- Copilot 默认关闭。开启后，本地已安装的 Copilot 语言服务器可能会将光标附近的文本发给 GitHub。
- 配置 SSH 文件夹后才会通过本机 SSH 客户端将远程文件同步到本地。另行打开 PDF 上传后，已保存文件成功编译时可能覆盖远端同名 PDF。

## 关闭与回退

关闭 **Highlight PDF selection in source** 可保留其余预览功能。要恢复以前的编辑器，请保存修改，切回 Orca 文本编辑器或之前的预览插件，再到插件设置中禁用或卸载 **LaTeX Sync**。本插件使用独立标识和缓存，可以与原版共存。

## 测试与致谢

在仓库根目录依次运行 `orca plugin validate .`、`orca plugin check .` 和 `orca plugin test .`。截图由真实的分栏编辑器和编译进程生成，使用隔离的 Chromium 测试环境、本地 Orca 接口适配器和虚构的纸飞机样稿。

本项目独立改编自 Shaked M. 的 [LaTeX Preview](https://github.com/shakedm100/orca-latex-preview)，新增 PDF 选区联动、独立高亮开关和独立缓存，修复了 Windows 盘符大小写影响预览缓存复用的问题。详见 [MIT 许可证](LICENSE) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。
