# 残差流 · Residual Stream

面向用过 LLM、懂一点代码的学习者的 Transformer 互动课程。React + TypeScript + Vite；Capacitor 包装为 iPhone 应用。界面与课程支持中文、英文。

13 课覆盖预测、切词、向量、注意力、Q/K/V、softmax、因果掩码、多头、RoPE、残差/MLP、采样、训练与现代架构。前 4 课免费，首个入口是完整的注意力掩码实验，其余 9 课和综合练习通过 iOS 非消耗型内购解锁。

实验使用教学用的小词表和矩阵；训练章为阶段讲解，不进行真实模型训练。课程标称约 2 小时，实际完成时间和学习效果尚待真实学员验证。

直接体验免费注意力实验：[中文](https://alexaliao001.github.io/residual-stream/?lang=zh#/chapter/loom) · [English](https://alexaliao001.github.io/residual-stream/?lang=en#/chapter/loom)。切换因果掩码，观察连线与矩阵怎样变化，无需配置开发环境。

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

## 只读商业核验

```sh
node scripts/check-commercial-status.mjs
node --test scripts/summarize-sales-report.test.mjs
node scripts/summarize-sales-report.mjs /path/to/SalesReport.txt.gz
```

状态检查只执行 GET，读取 `ASC_API_KEY_CONFIG` 或 `~/.appstoreconnect/api_key.json` 中的 `key_id`、`issuer_id`、`key_filepath`。销售报表还需 `ASC_VENDOR_NUMBER`，或同一私有配置中的 `vendor_number`；默认检查两天前的日报，`ASC_REPORT_DATE=YYYY-MM-DD` 可指定日期。没有凭据时仍检查公开商店；报表缺失或无权限保留为未知，不计作零收入。

汇总器只统计本应用 SKU 与内购 ID 同时匹配的记录，分别处理币种、退款、促销及待核实调整。输出是指定报告范围的预计所得，不是银行到账、净利润或独立客户证明。不要重复相加重叠期间的报告。原始报表与私有核验输出放在已忽略的 `docs/validation/private/`，不要提交凭据或财务数据。
