# 安卓 App

安卓安装包位于 [Android 1.0.0 发布页](https://github.com/SilenceLight-Eco/academic-research-hub/releases/tag/android-v1.0.0)。下载 `academic-research-hub-android.apk`，在手机文件管理器中打开并按系统提示允许此次安装。支持 Android 8.0 及以上，不依赖 Google Play 安装服务。

这是独立安卓应用：有自己的图标和登录存储，通过 HTTPS 加载现有工作台。首次启动后点击“登录同步”，使用原有邮箱账号；Chrome 的登录状态不会自动复制到 App。网页功能更新通常无需重装；安卓文件处理等原生能力更新需要下载安装新版 APK。同一应用 ID 与持续保存的签名证书支持覆盖安装，覆盖安装会保留应用数据。不要先卸载旧版；卸载或清除应用数据会清除本机缓存及未同步内容。

## 文件与操作

- 上传：调用系统文件选择器，支持多选，不申请读取全部存储空间的权限。
- 导出：Markdown、CSV、备份 ZIP 等本机生成的文件可选择保存位置，分块写入，避免一次性把整个文件转为 Base64；取消保存不会显示成功。下载外部论文可能由系统浏览器处理。
- 返回：有网页历史时返回上一页；在首页连续按两次返回桌面，保留后台任务。
- 右上角菜单：手动刷新、在浏览器中打开、下载 App 更新和关于。
- 登录会话与本机内容持久保存。切换后台时沿用网页的自动保存；系统强制结束应用不能保证尚未完成的上传或云端保存成功。

## 实际限制

需联网加载工作台与云端数据，不能保证完整离线使用。App 使用相同 Supabase 服务，因此服务额度、附件单文件上限和期刊数据源故障仍按原有配置执行。安卓不能连接另一台电脑上的 Zotero 桌面桥接；专注页面在锁屏、系统节电或被强制结束时不能保证准时提醒。不要把这些能力当成已完成的原生后台服务。

## 构建和签名

源码在 `android/`，GitHub Actions 工作流 `Android APK` 执行单元测试、Android Lint 和签名 APK 构建，并验证 APK 签名。依赖固定为 Gradle 8.11.1、Android Gradle Plugin 8.9.2、Java 17、Android SDK 35；在安装对应 Android SDK 的机器上可执行 `gradle -p android testReleaseUnitTest lintRelease assembleRelease`。

发布构建依赖仓库 Secrets：`ANDROID_KEYSTORE_BASE64`（PKCS12 证书）和 `ANDROID_KEYSTORE_PASSWORD`；别名为 `academic-hub`。密钥不得提交 Git，已有密钥不得重新生成后覆盖，否则已安装应用无法正常更新。仅可信维护者可修改和运行使用这些密钥的工作流。

安装包校验值见同一 Release 的 `SHA256SUMS.txt`，签名摘要见 `signature.txt`。构建通过不等同于真机兼容验证；手机上仍应核对登录、刷新后会话、选择文件上传与导出。
