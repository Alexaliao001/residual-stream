# 残差流 · Residual Stream

面向用过 LLM、懂一点代码的学习者的 Transformer 互动课程。React + TypeScript + Vite；Capacitor 包装为 iPhone 应用。界面与课程支持中文、英文。

13 课覆盖预测、切词、向量、注意力、Q/K/V、softmax、因果掩码、多头、RoPE、残差/MLP、采样、训练与现代架构。前 4 课免费，首个入口是完整的注意力掩码实验，其余 9 课和综合练习通过 iOS 非消耗型内购解锁。

实验使用教学用的小词表和矩阵；训练章为阶段讲解，不进行真实模型训练。课程标称约 2 小时，实际完成时间和学习效果尚待真实学员验证。

## 运行与验证

Node.js 22 或以上：

```sh
npm ci
npm run dev
```

```sh
npm test
npm run test:flow
npm run test:funnel
TEST_BASE_URL=http://127.0.0.1:5173 npm run test:curriculum-ui
```

浏览器测试需要运行中的开发服务器与本机 Chrome。`TEST_BASE_URL` 指定地址，`CHROME_PATH` 指定 Chrome 可执行文件。测试启动独立无头浏览器，不使用日常浏览器的账户或进度。本机开发模式的模拟解锁不会收费。

## 正式构建

```sh
npm run build
npm run check:release
npm run preview -- --host 127.0.0.1 --port 4176
```

另一个终端运行 `npm run test:production`。生产环境不接受截图或模拟解锁参数，网页端不提供内购。App Store 正式公开后，核验商品链接，再更新 `src/lib/product.ts` 中的 `APP_STORE_RELEASED`。

```sh
npm run ios
fastlane ios archive
```

`ios` 会构建、校验、同步并逐文件比较原生资源；`archive` 只生成本地归档和 IPA。`fastlane ios ship` 会上传并提交审核，应在确认版本状态、商品和购买/恢复测试结果之后执行。源码或归档准备完成不代表已经上传或通过审核。

## 截图与发布

`npm run build:shots` 输出到 `dist-shots`；正式发布只使用 `dist`。截图预览运行 `npm run preview -- --outDir dist-shots --port 4177`，另一个终端运行 `TEST_BASE_URL=http://127.0.0.1:4177 npm run shots`。正式资源检查会拒绝截图构建。

GitHub Pages 在 `main` 推送后运行单元/数值/权益回归，再构建和检查生产资源。商店文案位于 `fastlane/metadata`；支持页为 `public/support.html`，隐私页为 `public/privacy.html`。
