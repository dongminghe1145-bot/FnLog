# FnLog 2.0 Beta 1

Log Studio · 内部测试构建 · versionCode 30

## 更新日志

- 增加离线解题，支持实数算式、部分代数方程与方程组、化简、求导、不定积分和有限点极限。部分题型显示步骤，可代回数值检查、预览图像、写入笔记并重新打开。计算可中止，超时自动结束。
- 在原九个模块上方增加解题入口，沿用 1.2.2 的交互和计算修正。宽屏支持输入、结果、预览并排，另有本机搜索和四语言调整。
- 新增完整备份、口令加密完整备份、笔记 Markdown 导出与系统打印存 PDF。普通备份仍排除个人笔记及 Ink。完整备份包含上述个人内容，请妥善保管。口令丢失无法恢复。
- 增加原生前台计时、计时磁贴、四个桌面快捷方式和文本分享入口。新增计算按键触感及计时结束声音、振动、通知设置。
- 新增 FOREGROUND_SERVICE 用于计时期间运行服务，POST_NOTIFICATIONS 用于 Android 13 及以上显示通知。拒绝授权会限制通知栏显示。关闭结束通知不会关闭运行期间的服务通知。无账号、遥测和新增云服务。手动汇率刷新仍需联网。

## 测试前须知

这是未签名的测试构建。请先在测试设备安装正式 1.1，使用模拟笔记、笔迹、历史和函数测试覆盖。1.1 普通备份不能恢复私人笔记和笔迹。不要先卸载，不建议直接在唯一存有重要数据的设备上验证。独立候选版的不同包名不能自动迁移。恢复仅替换文件内的项目，其他项目保留。恢复失败会尝试回滚已写入的项目，进程在写入时被强制结束不保证回滚。

## 已知限制与验收

- 数学引擎使用 Nerdamer 2.1.0 和 mathsteps 0.2.0。实数、弧度制，方程以 x 为主，方程组用分号分隔。支持范围有界，复杂方程可能漏解。代回为数值抽检，不证明解集完备。化简后需复核定义域。微积分步骤有限，极限有数值启发式检查。图像预览为固定窗口采样。
- 未接入 vivo 原子岛，使用常规通知。磁贴打开 FnLog 并切换当前计时。使用非精确唤醒，省电模式可能造成延迟。重启后在下次打开应用时读取已存进度，不保证重启后自动提醒。番茄钟跨多阶段的后台连续提醒未验证。
- 必须由本机签名后验证 1.1 覆盖升级、全新安装、锁屏、进程重启、拒绝通知、系统文件选择、打印、分享、快捷方式、磁贴及真机 TalkBack。旧系统导出可能进入应用专属下载目录。部分错误提示可能仍为中文。浏览器布局测试不等同于真机性能测试。
- 本次未发布。验收后如按计划发布，使用 v2.0-beta.1 Pre-release，保留 Latest 正式版。

## 构建和签名

基线为 v1.1 的 0231cc70310da439dca26d92d5e42d4fd62476ab。源码已包含内嵌资源。使用 JDK 21、Android 35 平台与 Build Tools 35、D8 9.6.3。在仓库根目录执行以下命令，按本机路径设置环境变量。

```bash
export ANDROID_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
export PATH="$ANDROID_HOME/build-tools/35.0.0:$PATH"
export D8_JAR=/path/to/r8-9.6.3.jar
bash android/unsigned.sh
```

只使用原 MathLab 密钥。以下命令使用交互式密码提示。请将 KEYSTORE 指向本地密钥库，将 KEY_ALIAS 设置为原有别名。对照正式版证书 SHA-256 指纹，并确认 v1、v2、v3 均为 true。

```bash
apksigner sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out FnLog-2.0-Beta1.apk android/output/FnLog-2.0-Beta1-unsigned.apk
apksigner verify --verbose --print-certs FnLog-2.0-Beta1.apk
apksigner verify --print-certs FnLog-1.1-android-universal.apk
```

若使用单独下载的未签名文件，替换命令中的输入路径即可。勿将私钥纳入源码。

如需修改内嵌解题器，在 tools/beta 中运行 npm ci 后运行 python3 build.py，生成 web 与 Android 两份相同资源。baseline 为经核对后沿用的 1.2.2 页面层。勿使用旧版发布脚本。测试所需 Playwright 由测试环境提供，CHROME 指向 Chromium 可执行文件。

```bash
node tests/regression.mjs
node tests/beta.cjs
node tests/smoke.mjs
node tests/handwriting.mjs
```
