---
description: "遗留兼容 shim，使针对旧 client runtime 构建的第三方客户端 bundle 仍可加载，供维护者判断何时移除。"
kind: "package-reference"
---

# @deepseek-ai/dsh-client-runtime（兼容 shim）

[English](README.md) | 中文

## 概述

**遗留包。不要基于它构建新代码。** 旧的 client runtime 已在 `dsh` 0.1.2-alpha.1 中迁移：它原先提供的 `sessions` 与 `workspaces` 客户端服务，现在归 `@deepseek-ai/dsh-api-session-controller` 与 `@deepseek-ai/dsh-api-workspace-controller` 所有。针对旧 harness 发布的第三方客户端 bundle（例如 `@linxin666/dsh-web-ui-all` 0.1.x）仍会从浏览器模块表中 `require("@deepseek-ai/dsh-client-runtime/client")`，因此本 shim 提供一个模块表行，恰好导出这些 bundle 所使用的成员。

## 目录

- [使用本包](#use-this-package)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用本包

本 shim 导出：

- `createSnapshotStore(init, opts)`——快照 store，带有 `getSnapshot`、`subscribe`、`update`（immer 风格的 draft 修改）与 `set`，以及可选的整值 `localStorage` 持久化（`opts.persist.name`）和按 `requestAnimationFrame` 批量通知（`opts.flush === "raf"`）。
- `defineStore(decl)`——声明式 store 构建器（`{ init, actions, persist }`），返回 `{ spec, create(scopeKey) }`。

本 shim **不**注册 `sessions`／`workspaces` 服务，因此不会与现今拥有这些名称的 api 控制器冲突。其客户端入口 `apply` 是空操作。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>面向维护者的工作背景——点击展开</summary>

无。

</details>