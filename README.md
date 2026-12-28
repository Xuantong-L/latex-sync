# LaTeX Sync

[简体中文](README.zh-CN.md) · [Download v1.0.0](https://github.com/Xuantong-L/latex-sync/releases/tag/v1.0.0) · [Try the example](examples/glider.tex)

Drag across a passage in the PDF and release the mouse. The editor scrolls to the corresponding LaTeX and highlights the source. The PDF keeps its selection so you can copy it. Select another passage to move the highlight, or click a blank area to clear it.

![A selection across two PDF lines highlights lines 25 and 26 in the source](images/glider.png)

## Install

Use **Orca 1.4.248 or later** and a local TeX distribution such as TeX Live or MiKTeX. Install the engine and packages your document needs. A full TeX Live installation includes SyncTeX, latexmk, BibTeX and Biber. Make the tools available on PATH or set **Extra TeX bin folder** in Orca’s plugin settings. No npm install is needed.

In Orca's Plugins settings, install from the [GitHub repository](https://github.com/Xuantong-L/latex-sync) or use the CLI to select this version.

```sh
orca plugin install Xuantong-L/latex-sync@v1.0.0
```

Read the source, publisher and permissions in Orca's approval prompt. If you trust them, use the confirmation command Orca prints for those exact files. You can also extract the [release ZIP](https://github.com/Xuantong-L/latex-sync/releases/download/v1.0.0/latex-sync-1.0.0.zip) and run `orca plugin install ./latex-sync-1.0.0` from its parent folder. Keep the folder structure intact.

## Use the split view

1. Open a trusted project in Orca. Choose **LaTeX Sync | Editor + PDF** for a `.tex` file in the editor picker. For a first run, try [glider.tex](examples/glider.tex).
2. Wait for **PDF up to date**. Select “The wider wing” through “blue marker.” The highlight spans two source lines. Try selecting “horizontal distance” backwards on the next paragraph. [See the reverse selection](images/ratio.png).
3. Double-click the PDF for a SyncTeX jump. Press **Ctrl+Alt+J** in the editor to find the cursor's position in the PDF. **Ctrl+Enter** recompiles. On macOS you can use Command in place of Ctrl.
4. Use the gear menu to change **Source follows the PDF** and **Highlight PDF selection in source** independently. Automatic builds wait 400 ms after typing by default. Check **Log** if a build fails.

Auto mode respects a `% !TeX program = lualatex` directive. Otherwise it selects XeLaTeX for fontspec, unicode-math or polyglossia and pdfLaTeX by default. For an included file, set a root directive such as `% !TeX root = ../main.tex` near the top. The plugin prefers latexmk and can run the engine and bibliography passes directly. Install the appropriate bibliography tool and any required fonts.

## Matching and limits

The plugin combines the PDF text layer, nearby words and SyncTeX positions at both ends of the selection. It accounts for line wrapping, ligatures and common two-column layouts. An approximate match has a lighter, dashed mark. Short repeated phrases, macros, math, generated references and unusual reading order may yield only a line match or no highlight. Try a longer selection or double-click. Scanned images have no text layer, and selections must fit within five rendered pages. Dragging only highlights the active source file.

## Trust and data

**Open trusted projects only.** This plugin runs as a trusted Node worker with your account's filesystem and process access. The Orca permissions below govern host API calls. They do not sandbox TeX or the worker.

| Orca access | Purpose |
| --- | --- |
| `workspace:read` | Find workspaces and the current context. When Orca does not provide a file path, the worker may inspect TeX sources in other available local workspaces to identify the document. |
| `workspace:write` | Request that Orca open a related source file for navigation. A highlight only decorates the editor. |
| `settings:own` | Read and persist this plugin's preferences. |

Local builds use the current editor text, including unsaved changes. Build files and previews can persist in the OS cache under `orca-latex-sync` and in the viewer's local storage. **Output folder** can redirect generated files into the project and replace files with matching names.

- Unrestricted shell escape and project latexmkrc execution are off by default. Your TeX distribution's defaults and user or system configuration can still run commands.
- Copilot is off by default. Enabling it can send text around the cursor to GitHub via your installed Copilot language server.
- SSH is inactive until you configure folders. It uses your SSH client to mirror remote files locally. Optional PDF upload can overwrite the remote PDF after a successful build from saved files.

## Disable or remove

Turn off **Highlight PDF selection in source** to keep the rest of the preview. To switch back, save your edits, choose Orca's text editor or your previous preview and disable or uninstall **LaTeX Sync** in Plugins. The plugin has its own identity and cache. You can keep other editors installed.

## Development and credits

Run `orca plugin validate .`, `orca plugin check .` and `orca plugin test .` from the repository root. The screenshots show the real split editor and worker rendering the fictional glider example in an isolated Chromium test with a local Orca API adapter.

An independent adaptation of [LaTeX Preview by Shaked M.](https://github.com/shakedm100/orca-latex-preview). This version adds selection-to-source matching, a separate toggle and cache, and a Windows drive-letter fix for preview reuse. See [MIT license](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md).
