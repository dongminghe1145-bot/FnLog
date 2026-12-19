# FnLog 1.0 标准打包复核

## 本版

- 版本：versionCode 26 / versionName 1.0
- 包名：com.mathlab.functionworkshop
- HTML SHA-256：`3ff97cc909cc87694321f08e9000a04797405eb1e20da0ab47e18f12ef9ff41d`
- classes.dex SHA-256：`73bc43b99fb762877266baede4a29b02e0bc4168d15bca7e77a9fd7cbfe8bca1`
- APK SHA-256：`73ea03e8c774837804bfa53595f7f973f9ba254db5ead42de29dfb727e6cae3c`
- 签名：MathLab Template（与 4.1 同一发布 key）
- 验证：v1 / v2 / v3 全部通过；zipalign 验证通过

## 打包链

1. javac（Java 21，target 8，android-23 bootclasspath）
2. Android 官方 D8 9.6.3（`--min-api 23`）生成标准 classes.dex
3. aapt 7（android-23 framework）打包 resources/assets
4. zipalign -p 4
5. 官方 apksigner 签名（v1/v2/v3）

## 对上一篇审查的复核

- **DEX**：DEX 规范的 `string_data_item` 本来就是 `uleb128 utf16_size + MUTF-8 + NUL`，没有第二个 utf8 长度字段。旧包由 Debian 标准 `dx` 生成；本版已改用官方 D8 重新生成，排除工具差异。
- **v2/v3 签名**：旧 25 包和本版 26 包都用官方 `apksigner verify` 验证，v1/v2/v3 均为 true；其自算摘要不一致无法用官方工具复现，按其描述可能是自写校验器算法有误。
- **证书**：`CN=MathLab Template` 是我们的既有发布 key，不是默认模板证书；4.1 及此前所有可升级版本都用它。换证书会导致 4.1 用户无法升级、必须卸载并丢失本地数据，因此本次保留。

## 真机验证

本机 DSH 的手机操控当前关闭，无法在这里执行 `adb install`。静态检查（DEX 标准工具、apksigner、zipalign）全部通过；需要真机确认时，打开设置 → 手机操控 后可以再装一次。

## 未纳入本版

上一篇审查里“其他值得改进”的非打包项（i18n 词典清理、显式 data-i18n、tab 键盘方向键、缩放、低版本 saveFile 提示、fetchRates 校验、加载失败页翻译、启动浮层时长、targetSdk 35 等）没有塞进 26，避免扩大本次 1.0 变更面。
