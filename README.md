# FnLog 2.0 Beta 2

[Release notes and test installation](docs/FnLog-2.0-Beta2.md) · [Stable version 1.1](https://github.com/dongminghe1145-bot/FnLog/releases/tag/v1.1)

The original stable release documentation follows.

# FnLog

> [!IMPORTANT]
> ## 📦 下载 Android 正式版 APK
>
> **请前往 [Releases](https://github.com/dongminghe1145-bot/FnLog/releases) 页面，在对应版本的 “Assets” 中下载：**
>
> ### [`FnLog-1.1-android-universal.apk`](https://github.com/dongminghe1145-bot/FnLog/releases)
>
> **不要点击 “Code → Download ZIP”**，那是源代码，不能直接安装。
>
> 下载后请核对 Release 中的 SHA-256；Android 可能提示“未知来源/风险应用”，这是未通过 Google Play 分发的正常提示。只从本仓库 Release 安装，不要全局关闭 Play Protect。

| 我想…… | 去哪里 |
|---|---|
| 安装 Android 正式版 | **Releases → Assets → `FnLog-1.1-android-universal.apk`** |
| 查看/编译源码 | **Code → Download ZIP** 或 `git clone` |
| 反馈问题 | **Issues** |

一个离线优先、单文件网页 + Android WebView 壳的数学工作台。

**状态：1.1 正式版（versionCode 29）**  
应用名：FnLog  
包名：`com.mathlab.functionworkshop`

## 已实现

- 科学计算器、计算历史
- 函数图像、导数、切线、多曲线、参数 `k`
- 爱心 / 玫瑰 / 蝴蝶参数曲线模板
- 进制换算与公开汇率接口换算
- 本地手写识别
- 线性 / 二次 / 数值方程
- 番茄钟 / 倒计时 / 秒表
- 统计与线性回归
- 变量与自定义函数
- 计算器按键轻触反馈（跟随系统触摸反馈）
- 1.0 动效语言：启动、转场、Tab、曲线/模板动画；支持减少动效
- 函数实验室：参数动态演示、定积分与极值分析
- 公式手册：29 条常用公式，搜索、收藏、示例与绘图
- 数学笔记：保存计算结果、函数表达式和参数
- FnLog Ink：个人手写学习，默认关闭，数据仅存本机
- 近似分数显示与基础根式化简
- 自定义启动模块与版本介绍
- Apple Dark / Apple Light、跟随系统
- 纯黑 / 纯白主题（4.1 新 UI 固定黑白，强调色选择已移除）
- 手机与 8.3 / 10.9 / 11 / 12.9 英寸平板适配
- FnLog 波形标识、新应用图标、1.0 启动动效（可跳过）

## 目录

```text
web/index.html          可直接打开的单文件网页
android/                Android WebView 工程
  AndroidManifest.xml
  build.sh
  assets/index.html     与 web/index.html 同步的页面
  src/                  Java 原生壳
  res/                  图标、启动页、主题资源
  tools/make_icons.py   图标生成脚本
```

## 网页端

直接用浏览器打开 `web/index.html`。核心功能不依赖服务器；只有“更新参考汇率”会访问公开接口。

## Android 构建

需要：`javac`、`aapt`、`zipalign`、`apksigner`、Android API 23 的 `android.jar`；DEX 用官方 D8（推荐）或 `dalvik-exchange`。

签名密钥**不在本仓库中**，也不会随源码分发。构建前设置自己的 keystore 与密码：

```bash
export D8_JAR=/path/to/r8.jar   # 1.0 推荐；不设置则回退 dalvik-exchange
export KEYSTORE=/path/to/your-release.jks
export KEY_ALIAS=your-key-alias
read -rsp 'STORE_PASS: ' STORE_PASS; export STORE_PASS; echo
read -rsp 'KEY_PASS: ' KEY_PASS; export KEY_PASS; echo
cd android && ./build.sh
```

- 不要把 `.jks`、`.keystore`、密码、`.env` 提交到 Git。
- 建议在 GitHub Actions 中使用 Secrets，或只在本地构建签名 APK。
- 1.0 正式包使用 D8 9.6.3 生成 DEX；`build.sh` 在设置 `D8_JAR` 时走 D8，否则回退 `dalvik-exchange`。
- 正式 keystore 丢失后，后续版本无法覆盖升级；请单独离线备份。

## 1.1

- **函数实验室**：参数动态演示、定积分可视化和极值点分析。
- **公式手册**：29 条常用数学公式，支持搜索、收藏、示例计算与绘图。
- **数学笔记**：记录计算结果、保存函数表达式及参数，随时恢复曲线。
- **FnLog Ink**：通过主动纠正逐渐适应用户书写习惯；默认关闭，学习数据只在本机。
- **近似分数 / 根式化简**、自定义启动模块与版本介绍。
- 修复部分一元二次方程重根判断、自定义函数调用、隐式乘法发送至图像等问题；优化手写识别与模块联动。
- 更新日志见 [docs/FnLog-1.1-release-notes.md](docs/FnLog-1.1-release-notes.md)；1.1 新增界面文案目前为中文，四语言补齐排在 1.1.1。

## 1.0

- **动效语言**：启动波浪、页面/子模式切换、Tab/图标、曲线/模板绘制、滑动下划线统一动效；`prefers-reduced-motion` 下自动降级。
- **按键轻触**：计算器键按下使用 Android 原生 `KEYBOARD_TAP`，跟随系统触摸反馈。
- **英文顶栏**：`Calculate / Functions` 在顶栏缩为 `Calc / Funcs`，320 宽度不再挤压两侧按钮。
- **标准打包**：1.0 正式包使用 javac + D8 9.6.3 生成 DEX（DEX 035），MathLab 签名，v1/v2/v3 验证通过。
- 包含 Beta 4.1 全部内容；更新日志见 [docs/FnLog-1.0-release-notes-bilingual.md](docs/FnLog-1.0-release-notes-bilingual.md)。

## Beta 4.1

- **其余六页新 UI**：图像、换算、手写、方程、计时、统计统一为大标题、无卡片、药丸控件。
- **历史记录面板**：手机端点历史按钮从底部拉起；不再藏在键盘下方。
- **平板新布局**：保留标签栏，内容去卡片；计算器保留分栏与圆键。
- **切页回顶**：切换模块后回到顶部。
- 包含 Beta 4.0 的新计算器、FnLog 品牌、Muse 53 项修复、原生 saveFile。

## Beta 4.0

- **手写板改为深灰色**：底色 `#2c2c2e`、笔迹浅色，辅助线与提示文字同步调整，长时间书写不刺眼。
- **函数输入校验**：确认前检查括号是否闭合、绝对值竖线是否成对、函数是否缺少参数、表达式是否以运算符结尾，避免生成无效曲线。
- **删除可撤销**：删除曲线后 20 秒内，函数列表底部会出现「已删除 f(x) … 撤销」提示，可一键恢复。
- **键盘补充**：数字键盘新增 `|x|`、`π`、`e` 三个高频键。
- **手写记忆**：`x` 与 `×` 同时出现在候选时，记住上一次手动纠正的选择并优先排序。
- **零点与交点标记**：工具栏「⌖」开关，自动标出 `f(x)=0` 的零点（带坐标）和两条曲线的交点。
- **等比例坐标**：工具栏「1:1」开关，锁定纵横比，画圆和三角函数时不变形。
- **取值表**：函数列表「取值表」按钮，输入一组 x 生成各曲线对应的 f(x) 表格，可复制。
- **曲线命名与配色**：编辑函数时可填名称（如「速度」）、选 5 种颜色，图例和列表同步更新。
- **全显 / 全隐 / 复制曲线**：列表顶部一键切换全部显隐；每行「⧉」把当前表达式复制成新曲线。

## Beta 3.1 更新内容

新增：

- **手写识别增强**：网格由 24 加细到 28，模板加入旋转与错切增广，改为粗网格筛选 + 细网格匹配 + 投影轮廓相似度，并加入笔画数约束；补齐 `1` 与 `÷` 的笔画模板。内置评估集（旋转/错切/缩放/噪声扰动）top-1 由 89.9% 提升到 94.1%，top-3 达到 100%。
- **App 内多语言**：简体中文、繁體中文（香港）、English (US)、日本語；在“外观”里切换并记住选择，首次启动按系统语言自动匹配。
- **历史记录**：支持搜索、置顶、收藏；“清空”会保留置顶项。
- **会话恢复**：恢复输入内容；启动固定回到计算器（4.1 起不再恢复上次面板）。
- **本机数据导出 / 导入**：在“外观”里导出 JSON 备份或导入恢复，不引入云同步。
- **首次启动引导**：三步说明“算 / 画 / 存”，可跳过。
- **图像导出**：把当前函数图像导出为 PNG。
- **跨模块发送**：计算器 → 图像 / 数值求根，图像 → 计算器（代入 x₀）。
- **函数输入重构（手机 / 平板通用）**：函数改为列表式布局——左侧圆点切换显示/隐藏，中间显示 `f(x) = 表达式`，右侧编辑/删除；底部「＋ 输入…」打开几何画板式输入面板：多行表达式、数值/函数/运算/示例分类、数字与运算符键盘、退格。平板为左右分栏，手机为单栏。顶部输入框与快捷示例行收起。

改进与修复：

- 版本号统一为 **Beta 3.1**（`versionCode` 13）。
- 主页面加载失败时显示提示与“重试”，不再静默黑屏。
- 统计页出错时不再显示容易误解的空状态提示。
- 关闭 WebView 的 `file://` 通用跨域访问；Android 端汇率请求改由原生壳代发，并只允许两个公开汇率域名。
- 汇率请求不再依赖 `Promise.any`，兼容旧版 WebView。
- 外观面板加入焦点约束，键盘不会跳出面板。

## 网络与隐私

- 汇率：`api.exchangerate-api.com` 与 `open.er-api.com` 两个公开接口，无 API Key、无账号、无请求签名。
- 只有用户点击“更新参考汇率”才会发起请求；应用不会后台自动联网。
- 请求时汇率接口会看到设备 IP，但不会收到任何计算内容、历史或变量。
- 其余计算、绘图、手写、计时、统计均在本地运行。
- 数据只保存在设备浏览器的 `localStorage`，不会上传。
- 页面无第三方统计、无外部字体或脚本依赖。
- Android 端汇率请求由原生壳代发，且仅允许上述两个域名。

## 已知边界

手写识别是本地模板匹配；汇率免费接口可能有延迟；函数图像固定使用弧度制；方程模块目前是 2 元 / 3 元线性方程和一元二次 / 数值解。

- 原生后台计时与 vivo 原子岛尚未包含。
- 图内动态读屏标签在英文下仍为中文，后续补齐无障碍。
- 1.1 新增的公式手册、数学笔记、启动模块等新界面目前为中文文案，四语言在 1.1.1 补齐。

## License

MIT License · © 2026 dongminghe1145-bot

详见 [LICENSE](LICENSE)。
