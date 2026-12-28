# Third-party notices

LaTeX Sync is an independent adaptation maintained by [Xuantong-L](https://github.com/Xuantong-L). The upstream projects retain their copyrights. Their maintainers do not publish this distribution.

| Component | Origin and licensing | How it is used |
| --- | --- | --- |
| LaTeX Preview 0.6.0 | [Shaked M., upstream source](https://github.com/shakedm100/orca-latex-preview/tree/fd2376010af6bb19e2f31a7cd0dacf7c5a5547af) · [MIT](LICENSE) | Editor, worker, compilation, SyncTeX, tests and build tooling. This adaptation adds PDF selection matching, source decorations, an independent cache and settings, a Windows cache fix, new branding, documentation and a fictional example. |
| orca-autocomplete | [actus7, upstream source](https://github.com/actus7/orca-autocomplete/tree/bb1a8cfb7832864212bd067264fdb09e10e4a52f) · [MIT](LICENSE.autocomplete) | The optional Copilot integration includes adapted server discovery, transport and context logic inherited through LaTeX Preview. |
| CodeMirror 6 | [CodeMirror](https://codemirror.net/) · [MIT notices for the bundle and its dependencies](licenses/codemirror.txt) | The editor uses the upstream JavaScript bundle in `editor/vendor/codemirror.mjs`. The license file groups dependencies with identical license texts. |
| PDF.js 4.10.38 | [Mozilla PDF.js](https://github.com/mozilla/pdf.js/tree/v4.10.38) · [Apache License 2.0](editor/vendor/pdfjs/LICENSE) | The unmodified `build/pdf.min.mjs` and `build/pdf.worker.min.mjs` files from [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist/v/4.10.38) render pages and selectable text. The license headers are retained. |

## Distribution

The [MIT license](LICENSE) covers the plugin and its original artwork and example. The components above retain their own terms. Keep these notices and the bundled license files with redistributed copies. The screenshots use the sample in [examples/glider.tex](examples/glider.tex).

The JavaScript dependencies are already included. Maintainers can rebuild the CodeMirror bundle with `npm install` followed by `npm run build` in [tools/codemirror-bundle](tools/codemirror-bundle). This uses esbuild at build time only. Review any changed dependencies and refresh their notices before redistributing a rebuilt bundle.

Orca, TeX distributions, system fonts, SSH, GitHub Copilot and its language server are external tools. They are not bundled with this plugin.
