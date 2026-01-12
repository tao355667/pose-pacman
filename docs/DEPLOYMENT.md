# 部署指南

本文档详细说明如何将AI目标检测应用部署到不同平台。

## Web部署

### 构建

```bash
npm run build
```

构建产物将输出到 `dist/` 目录。

### 部署到静态托管服务

#### Vercel

```bash
npm install -g vercel
vercel
```

#### Netlify

```bash
npm install -g netlify-cli
netlify deploy --prod
```

#### GitHub Pages

1. 在 `vite.config.ts` 中设置 base:

```typescript
export default defineConfig({
  base: '/your-repo-name/',
  // ...
})
```

2. 构建并部署：

```bash
npm run build
git add dist -f
git commit -m "Deploy"
git subtree push --prefix dist origin gh-pages
```

## Android部署

### 环境准备

1. **安装Android Studio**
   - 下载: https://developer.android.com/studio
   - 安装Android SDK
   - 配置环境变量 `ANDROID_HOME`

2. **安装Java JDK 17+**
   - 下载: https://adoptium.net/
   - 配置 `JAVA_HOME`

### 开发构建

```bash
# 1. 添加Android平台
npm run cap:add:android

# 2. 构建Web应用
npm run build

# 3. 同步到Android
npm run cap:sync

# 4. 打开Android Studio
npm run cap:open:android
```

### 在Android Studio中

1. **连接设备或启动模拟器**
   - 真机: 启用开发者选项和USB调试
   - 模拟器: Tools > AVD Manager

2. **运行应用**
   - 点击绿色播放按钮
   - 或: Run > Run 'app'

### 签名和发布

1. **生成密钥库**

```bash
keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

2. **配置签名**

在 `android/app/build.gradle` 中添加:

```gradle
android {
    signingConfigs {
        release {
            storeFile file('my-release-key.keystore')
            storePassword 'your-password'
            keyAlias 'my-key-alias'
            keyPassword 'your-password'
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
```

3. **构建发布APK**

```bash
cd android
./gradlew assembleRelease
```

APK位于: `android/app/build/outputs/apk/release/app-release.apk`

4. **构建App Bundle (推荐Google Play)**

```bash
./gradlew bundleRelease
```

AAB位于: `android/app/build/outputs/bundle/release/app-release.aab`

### 权限配置

确保 `android/app/src/main/AndroidManifest.xml` 包含必要权限:

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.INTERNET" />

<uses-feature android:name="android.hardware.camera" android:required="true" />
```

## iOS部署

### 环境准备

1. **macOS系统** (必需)
2. **Xcode 14+**
   - 从App Store安装
3. **Apple Developer账号**
   - 免费账号: 可开发测试 (7天)
   - 付费账号: $99/年，可发布App Store

### 开发构建

```bash
# 1. 添加iOS平台
npm run cap:add:ios

# 2. 构建Web应用
npm run build

# 3. 同步到iOS
npm run cap:sync

# 4. 打开Xcode
npm run cap:open:ios
```

### 在Xcode中

1. **配置签名**
   - 选择项目 > Signing & Capabilities
   - 选择Team (Apple Developer账号)
   - 自动管理签名

2. **连接设备**
   - 通过USB连接iPhone/iPad
   - 信任开发电脑

3. **运行应用**
   - 选择目标设备
   - 点击播放按钮

### 发布到App Store

1. **配置App信息**

在 `ios/App/App/Info.plist` 中:

```xml
<key>NSCameraUsageDescription</key>
<string>需要摄像头权限进行物体检测</string>
```

2. **创建App Store Connect记录**
   - 访问: https://appstoreconnect.apple.com
   - 创建新应用
   - 配置元数据、截图等

3. **Archive构建**
   - Product > Archive
   - Distribute App
   - 选择App Store Connect
   - 上传

4. **提交审核**
   - 在App Store Connect中提交审核

## 持续集成/部署 (CI/CD)

### GitHub Actions示例

创建 `.github/workflows/deploy.yml`:

```yaml
name: Build and Deploy

on:
  push:
    branches: [ main ]

jobs:
  build-web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v3
        with:
          name: web-build
          path: dist/

  build-android:
    runs-on: ubuntu-latest
    needs: build-web
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - uses: actions/setup-java@v3
        with:
          distribution: 'temurin'
          java-version: '17'
      - run: npm ci
      - run: npm run build
      - run: npx cap sync android
      - run: cd android && ./gradlew assembleRelease
      - uses: actions/upload-artifact@v3
        with:
          name: android-apk
          path: android/app/build/outputs/apk/release/
```

## 性能优化建议

### Web版优化

1. **代码分割**

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'tensorflow': ['@tensorflow/tfjs', '@tensorflow-models/coco-ssd'],
          'vendor': ['vue', 'pinia'],
        },
      },
    },
  },
})
```

2. **懒加载模型**

```typescript
const loadModel = async () => {
  const { YoloAlgorithm } = await import('./algorithms/YoloAlgorithm');
  return new YoloAlgorithm();
};
```

### 移动端优化

1. **减小APK大小**
   - 启用ProGuard混淆
   - 移除未使用的资源
   - 使用App Bundle代替APK

2. **优化启动速度**
   - 延迟加载非关键模块
   - 使用SplashScreen

3. **电池优化**
   - 降低默认帧率
   - 在后台暂停检测

## 故障排查

### Android常见问题

1. **构建失败: SDK not found**
   - 检查 `ANDROID_HOME` 环境变量
   - 安装所需SDK版本

2. **摄像头权限被拒**
   - 检查AndroidManifest.xml权限
   - 在设置中手动授予权限

3. **应用崩溃**
   - 查看logcat日志
   - 检查内存使用

### iOS常见问题

1. **签名失败**
   - 确保使用有效的开发者账号
   - 检查证书和配置文件

2. **摄像头不工作**
   - 检查Info.plist中的权限描述
   - 确保在真机上测试

### Web常见问题

1. **摄像头无法访问**
   - 需要HTTPS或localhost
   - 检查浏览器权限

2. **模型加载慢**
   - 使用CDN托管模型文件
   - 实现模型缓存

## 更新和维护

### 更新Web内容

```bash
npm run build
npm run cap:sync
```

### 版本管理

更新 `package.json` 和 `capacitor.config.json` 中的版本号:

```json
{
  "version": "1.0.1"
}
```

### 热更新 (Capacitor)

考虑使用 [Capgo](https://capgo.app/) 或类似服务实现OTA更新。

## 监控和分析

### 集成分析工具

```bash
npm install @capacitor/app @capacitor/browser
```

### 错误跟踪

考虑集成 Sentry 或类似服务:

```bash
npm install @sentry/vue @sentry/capacitor
```

## 参考资源

- [Capacitor官方文档](https://capacitorjs.com/docs)
- [Android发布指南](https://developer.android.com/studio/publish)
- [iOS发布指南](https://developer.apple.com/app-store/submissions/)
- [Vite部署指南](https://vitejs.dev/guide/static-deploy.html)
