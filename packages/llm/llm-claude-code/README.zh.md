---
description: "基于 Claude Code 的 ctx.llm LLM 适配器：部署如何通过用户自己的无头 Claude Code 登录处理每次模型调用，而不是使用 Anthropic API 密钥。"
kind: "package-reference"
---

# @deepseek-ai/dsh-llm-claude-code

[English](README.md) | 中文

## 概述

使用 `dsh-llm-claude-code` 时，harness 通过以无头模式运行用户自己的 Claude Code 来处理每次模型调用，因此直接使用机器上已有的 Claude 订阅登录，DSH 不持有任何 Anthropic 密钥。当 Claude Code 已安装并登录、且希望以 Claude 作为会话模型时选择它。每次 `stream()` 调用对应一个无状态的 `claude -p` 进程，其输出被解码为 harness 的流，其中包括由 DSH 自身循环执行的原生工具调用。路由 id 为 `claude-code`；实际对话的是未经修改的真实 `claude` 二进制文件。

## 目录

- [使用此包](#use-this-package)
- [理解实现](#understand-the-implementation)
- [延伸阅读](#further-exploration)
- [模型体验](#model-experience)
- [已知限制与延后工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用此包

在已加载 LLM 服务和子进程运行时的组合中挂载该适配器；它会注册 `claude-code` 提供方路由。像其他路由一样选择它：提供方为 `claude-code`，再指定模型 id 或别名。

### 何时选择

当机器上装有已登录 Claude 订阅的官方 `claude` 可执行文件，并且希望会话通过它运行在 Claude 上时，选择此后端。可执行文件无法解析时，调用会以 `PROVIDER_UNAVAILABLE` 失败；该检查在本地完成，不会启动进程。

### 最小配置

```yaml
- name: '@deepseek-ai/dsh-subprocess-local'
- name: '@deepseek-ai/dsh-llm-claude-code'
```

| 字段 | 默认值 | 含义 |
|---|---|---|
| `executable` | `PATH` 中的 `claude`，否则 `~/.local/bin/claude` | 用户 `claude` 可执行文件的绝对路径或 `PATH` 名称；Windows 上需要原生 `.exe`，因为不使用 shell 垫片 |
| `nodeExecutable` | harness 自身的 Node | 运行工具 schema MCP 桩的 Node 可执行文件 |
| `timeoutMs` | `1800000` | 单次调用的整体期限 |
| `defaultContextWindow` | `200000` | 目录中未列出的模型 id 所假定的上下文窗口 |
| `accountsDir` | `<DSH 主目录>/claude-code/accounts` | 保存从 DSH 登录的各账户的 Claude Code 配置目录的根，每个账户一个 `<id>` 目录；见下文“从 DSH 登录 Claude 账户” |
| `accounts` | （无） | 登录时提供选择的 Claude 账户邮箱；实时生效：修改后无需重新挂载，下一次登录即采用 |
| `activeAccount` | （未设置） | 每次调用所使用的已登录账户的邮箱；实时生效：修改后无需重新挂载，下一次调用即采用 |
| `defaultConfigDir` | 已设置时为 `CLAUDE_CONFIG_DIR`，否则登录为 `~/.claude`、设置为 `~/.claude.json` | `claudeAccounts.makeDefault` 把登录换入的默认 Claude Code 配置目录；见下文“从界面选择账户” |
| `providerAliases` | （无） | 由同一适配器额外服务的提供方 id，例如 `anthropic`；见下文“服务其他提供方 id” |
| `privateBrowser` | `true` | 在第一个已安装的 Chrome、Edge 或 Firefox 的隐私窗口中打开登录页面，否则使用默认浏览器 |
| `credential` | （未设置） | 凭据记录键（例如 `llm-pi-ai/anthropic`），在没有可用的已登录账户时，其保存的访问令牌或 API 密钥用于认证 `claude` 子进程；未设置时 Claude Code 使用它自己的登录 |
| `rateLimitFile` | （未设置） | 每次调用后接收最新套餐用量读数的 JSON 文件；见下文“共享套餐用量读数” |
| `models` | （无） | 追加到内置目录或覆盖其条目的 `{ id, name, contextWindow?, description? }` |

生成的[配置目录](../../../docs/config-catalog.zh.md#deepseek-aidsh-llm-claude-code)是所有可接受字段及其 JSDoc 的完整来源。

### 模型与请求控制

`listModels` 返回当前的 Claude 模型（`claude-sonnet-5-5`、`claude-opus-5-5`、`claude-haiku-5-5`）以及别名 `sonnet`、`opus`、`haiku`。该目录仅供参考：任何模型 id 都会被接受并原样传给 `--model`，未列出的 id 使用 `defaultContextWindow`。每个模型都只声明文本输入（运行时会为这类路由把图片和文件转成文本），并提供 `low`、`medium`、`high`、`xhigh`、`max` 这几档强度，通过 `--effort` 传入；不声明默认强度，因此沿用配置档案自己的强度。`maxTokens` 会变成本次运行的环境变量 `CLAUDE_CODE_MAX_OUTPUT_TOKENS`。`temperature` 和 `stop` 在 `claude -p` 中没有对应项，会被忽略。

### 一次调用做了什么

每次调用都会创建一个全新的临时目录（即进程工作目录，结束后删除），其中保存 `system.txt`；带工具的请求还会保存 `tools.json` 和 `mcp.json`。它运行 `claude -p --output-format stream-json --verbose --include-partial-messages --no-session-persistence --setting-sources "" --strict-mcp-config --tools "" --permission-mode dontAsk --system-prompt-file <dir>/system.txt --model <model>`，选择了强度时追加 `--effort <effort>`，带工具的请求再追加 `--mcp-config <dir>/mcp.json --allowedTools mcp__dsh`。提示词通过 stdin 传入，因此没有命令行长度限制。`--setting-sources ""` 让用户的全局 `CLAUDE.md` 不进入运行，`--tools ""` 移除所有内置工具。

对话由 DSH 持有，所以运行是无状态的：历史作为一条 stream-json 用户消息发送，**每个转录元素一个文本块**（`<user>`、含 `<tool_call>` 元素的 `<assistant>`、`<tool_result>`、`<developer>`），DSH 系统提示词前面加一段说明该约定的简短文字，作为 `system.txt`。消息文本会被转义，内容无法伪造转录元素；更早轮次的推理内容会被省略。

按元素分块是提示词缓存生效的关键。Anthropic 只在内容块边界匹配缓存前缀，所以把历史发成一个不断增长的文本块时，历史从未命中缓存，每次调用都被重新写入（实测：长会话后期每次调用约 15 万缓存写入 token）。每元素一块后，每次调用从缓存读取之前的历史，只写入新增元素（在真实二进制上实测：第二次调用读取 16,031 token，写入 450）。同理，消息末尾不带“继续”块：历史之后追加任何内容都会移动缓存边界，该指令放在 `system.txt` 的前言中。

工具通过用 `node -e` 启动的 stdio MCP 桩提供给 Claude，该桩的 `tools/call` 永远不应答，因此 Claude 只能发出调用而无法执行。Claude 看到的每个工具名为 `mcp__dsh__<name>`；不符合 Claude 64 字符规则的名称会得到确定性的安全别名，并在返回时映射回来。一旦某条消息以 `tool_use` 结束，适配器立即发出 usage 和 `tool-calls` 结束事件并终止进程，不再等待 Claude 的下一轮。

### 从 DSH 登录 Claude 账户

插件会向可选的 `authorization` 接缝注册一个授权流程：记录 `llm-claude-code/claude-account`，标签为“Claude (Claude Code)”，只有一种方式“Sign in with Claude”。能渲染流程的界面因此可以在不依赖 `llm-pi-ai` 的情况下添加和切换 Claude 账户。没有该接缝的组合照常加载和运行，只是没有地方可以登录。

登录哪个账户由流程内部选择。它先给出由 `accounts` 中的邮箱和已登录邮箱组成的列表，外加一个“其他邮箱地址”条目，然后以无头模式运行真实的 `claude auth login --claudeai --email=<email>`，并把 `CLAUDE_CONFIG_DIR` 设为紧邻该账户最终目录 `<accountsDir>/<id>` 的暂存目录。`<id>` 是小写邮箱的文件系统安全短名加一小段哈希（`name-at-example.com-1a2b3c4d`），因此两个地址不会共用目录，任何 id 也无法指向根目录之外。子进程打印出登录页面后，流程把该 URL 作为通知交给用户，并询问页面显示的代码，把它写入子进程的 stdin；浏览器自行完成的登录同样可行。启用 `privateBrowser` 时，子进程的 `BROWSER` 是写在暂存目录中的一个小型启动器，它在隐私窗口中打开页面，因此普通配置文件里已经打开的 claude.ai 会话不会让错误的账户登录。

子进程以 0 退出后，流程在暂存目录中运行 `claude auth status --json`，读取实际登录的账户（其邮箱优先于所请求的邮箱），用暂存目录替换该账户原有的文件（有正在运行的 Claude Code 占用时短暂重试，仍失败则给出明确错误），并在流程键下提交唯一一条记录：`{ type: 'claude-code-accounts', accounts: [{ id, email, signedInAt }] }`，与已列出的账户合并，因此登录第二个账户不会丢失第一个。登录失败、被取消或超时（十分钟）时，会终止子进程，所有账户保持原样。暂存目录总会被删除，若其中含有链接则不予删除。

该记录不含任何密钥，DSH 也不调用任何 Anthropic 端点：令牌保存在各账户自己的目录中，由 Claude Code 自己存储和刷新。每次调用前，适配器读取 `activeAccount`（每次调用都会重新读取）和该记录；当该邮箱已列出且其目录中有 `.credentials.json` 时，子进程以 `CLAUDE_CONFIG_DIR=<accountsDir>/<id>` 启动。它优先于 `credential`，而 `credential` 又优先于 Claude Code 自己的登录。当前账户无法使用（从未登录、文件缺失、没有凭据服务）时，每种不同原因记录一条警告并回退；没有当前账户则保持静默。仅支持基于文件的凭据存储，因此把 Claude Code 登录保存在钥匙串中的平台无法使用此路径。

每次报告了套餐用量的调用，还会把它所用账户的读数保存在 `<accountsDir>/<id>/usage.json` 中（`fiveHour` 和 `sevenDay` 的 `{ utilization, resetsAt }` 以及 `updatedAt`，原子写入且不含密钥），与共享的 `rateLimitFile` 并存。`readAccountUsage(accountsDir, id)` 可读回某个账户的读数，供状态显示使用。

### 从界面选择账户

插件挂载期间会提供 `ctx.claudeAccounts` 服务，模型设置页的卡片通过 `api-settings-controller` 的 `claudeAccounts` Remote 命名空间读取它。`status()` 为每个邮箱返回一项（先是 `accounts` 列表，再是其他已登录账户），包含 `email`、`id`、`signedIn`（记录中列出且其目录内有 `.credentials.json`）、`active`、`signedInAt` 和 `usage`（该账户的 `usage.json`，`updatedAt` 为毫秒时间戳，账户尚未完成过调用时不存在），另有 `defaultAccount.email`（默认 Claude Code 设置文件中可读到的 `oauthAccount.emailAddress`）和 `activeAccount`。其中不含任何令牌。

`makeDefault(email)` 把一个已登录账户设为默认 Claude Code 配置的登录，此后新启动的每个 Claude Code 进程都以它运行；正在运行的会话可能保留旧账户，或在刷新时把它写回，因此请重启它们。默认配置取 `defaultConfigDir`，否则取 `CLAUDE_CONFIG_DIR`，再否则是 `~/.claude/.credentials.json` 与 `~/.claude.json`。它依次：拒绝未登录或没有已保存资料的账户；把两个默认文件备份到 `<默认目录>/dsh-backups/<时间戳>/`（保留最新五份）；把默认登录存回拥有它的账户目录（按邮箱匹配），确保 Claude Code 刷新过的令牌不会丢失；然后通过临时文件加重命名替换 `.credentials.json`，并且只把该账户 `.claude.json` 中的 `oauthAccount` 对象合并进默认文件，其余键保持不变（默认设置文件不是有效 JSON 时拒绝且不改动）。若第二次重命名失败，则恢复原登录。它返回 `{ ok: true, backupDir, unchanged }` 或 `{ ok: false, reason }`，从不返回令牌，且每次只执行一个切换。

### 服务其他提供方 id

`providerAliases` 用同一个适配器注册额外的提供方 id。若会话保存的路由指向一个已不再注册的提供方（例如关闭 `llm-pi-ai` 路由后的 `anthropic`），每一轮都会以 `NO_ADAPTER` 失败；设置 `providerAliases: ['anthropic']` 后，它就能通过无头 Claude Code 继续工作，会话保存的模型 id 原样传给 `--model`。id 必须非空、首尾无空格、不重复且不是 `claude-code`，否则插件拒绝挂载。已被其他插件服务的 id 会被跳过并记录一条警告，绝不会连累 `claude-code` 路由。每个别名在注册表中都是独立的路由，因此列出所有提供方及其模型的界面（模型选择器）会把同样的 Claude 模型在 `claude-code` 下和每个别名下各显示一次。

### 使用已保存的 DSH 凭据认证

将 `credential` 设为凭据记录键（例如 `llm-pi-ai/anthropic`），即可让 Claude Code 使用 DSH 已保存的 Anthropic 凭据运行。每次启动子进程前，适配器通过可选的凭据服务读取该记录。剩余有效期超过 60 秒的 pi-ai OAuth 授权，只会把**访问令牌**以 `CLAUDE_CODE_OAUTH_TOKEN` 交给子进程；`api-key` 记录则以 `ANTHROPIC_API_KEY` 交出其密钥。刷新令牌从不共享，因为 Claude Code 刷新会轮换它，并使 DSH 保存的副本失效。

此路由从不刷新授权，且仅在没有可用的已登录账户时才会使用。授权已过期、格式错误或缺失，未挂载凭据服务，或读取失败时，调用不会失败：子进程不带额外环境启动，使用 Claude Code 自己的登录，并且每种不同原因只记录一条警告（绝不含密钥）。`llm-pi-ai` 路由关闭期间没有任何一方刷新令牌，因此授权约 6 小时后会过期，此路由随即回退到 Claude Code 自己的登录。

### 共享套餐用量读数

Claude Code 在每次运行的 `rate_limit_event` 行中报告订阅的套餐用量。将 `rateLimitFile` 设为一个路径，适配器会把最新读数保存在那里，状态显示无需自己调用 Anthropic 的用量端点。该文件为 JSON：

```json
{
  "updatedAt": "2026-10-27T17:42:00.000Z",
  "fiveHour": { "utilization": 0.02, "resetsAt": 1793134800 },
  "sevenDay": { "utilization": 0.53, "resetsAt": 1793232000 }
}
```

`utilization` 是 0 到 1 的小数，`resetsAt` 是 epoch **秒**。只保留 `five_hour` 和 `seven_day` 两个窗口，事件中的其他内容一概不留。最近一次运行未报告的窗口保持其先前的值。文件只在调用结束时更新（以失败或工具调用结束的调用，只要该行已经到达也算），所以它与最近一次调用一样旧。写入先写同目录下的临时文件再重命名，在插件内串行执行，并会创建父目录。写入是尽力而为：失败从不使调用失败，且每种不同原因只记录一条警告。

### 失败与恢复

失败以 `LlmError` 抛出，运行时会将其规范化为终止性的错误结束事件：`AUTH`（未登录）、`QUOTA`（用量上限）、`RATE_LIMIT`、`SERVER`（过载或 5xx）、`CONTEXT_WINDOW_EXCEEDED`（提示词过长）、`EMPTY_RESPONSE`、`timeoutMs` 到期时的 `TIMEOUT`、调用方中止时的 `ABORTED`、可执行文件缺失或启动失败时的 `PROVIDER_UNAVAILABLE`，以及其余情况（结果失败、非零退出并引用 stderr 尾部、没有结果行）的 `PROVIDER_ERROR`。消息中从不包含提示词。超时或中止会通过子进程接缝终止子进程，并在删除目录前等待其整个进程范围结束。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内部细节——点击展开</summary>

### 设计理念

- **使用用户自己的客户端。** 适配器像交互式 `claude -p` 一样启动未经修改的 `claude` 二进制文件，订阅只通过 Anthropic 自己的客户端使用，不读取也不转发任何凭据。
- **Claude 提议，DSH 执行。** Claude 自带工具已关闭，其 MCP 工具永不应答，因此一次运行唯一能做的就是发出工具调用；权限、执行和历史仍由 DSH 的循环负责。
- **无状态运行。** 恢复 Claude 会话会让历史分属两个所有者，所以每次调用都重新发送完整转录。
- **共享进程所有者。** 启动、终止和进程范围清理都通过 `ctx.subprocess`，从不使用 `node:child_process`。

### 源码地图

| 文件 | 作用 |
|---|---|
| [`src/index.ts`](src/index.ts) | 插件入口：配置 schema、默认值、路由注册 |
| [`src/adapter.ts`](src/adapter.ts) | `ClaudeCodeLlmAdapter`：argv、临时文件、运行生命周期、失败映射、模型元数据 |
| [`src/decoder.ts`](src/decoder.ts) | stream-json 解码器：块重编号、usage、停止原因、结果行 |
| [`src/transcript.ts`](src/transcript.ts) | 经过转义的对话转录和 `system.txt` 文本 |
| [`src/names.ts`](src/names.ts) | `mcp__dsh__` 前缀和安全的工具名别名 |
| [`src/stub.ts`](src/stub.ts) | 永不应答的 MCP 桩的内联源码 |
| [`src/models.ts`](src/models.ts) | 内置模型目录和强度 |
| [`src/credential.ts`](src/credential.ts) | 已保存凭据记录到子进程环境的映射 |
| [`src/account.ts`](src/account.ts) | 账户 id、账户记录、其子进程环境，以及登录 URL 和状态解析器 |
| [`src/login.ts`](src/login.ts) | `claude auth login` 授权流程与受保护的账户替换 |
| [`src/browser.ts`](src/browser.ts) | 隐私窗口浏览器的选择与生成的启动脚本 |
| [`src/rate-limit.ts`](src/rate-limit.ts) | 共享套餐用量文件的串行原子写入器 |
| [`src/service.ts`](src/service.ts) | `claudeAccounts` 服务：带用量的账户状态，以及串行执行的默认登录切换 |
| [`src/default-login.ts`](src/default-login.ts) | 默认配置的路径，以及带备份的原子登录切换 |
| [`src/types.ts`](src/types.ts) | `claudeAccounts` 服务的浏览器安全词汇 |
| [`src/executable.ts`](src/executable.ts) | 同步的可执行文件查找 |

### 运行流程

`stream()` 先拒绝已中止的信号，定位可执行文件，创建临时目录，并设置与调用方信号融合的 `dsh-timeout` 期限。它写入文件，带着融合后的信号启动子进程（中止时由接缝终止它），并随到随解码 stdout 行：始终为空的思考块会消失（其 token 仍计入 `reasoningTokens`），块索引按首次发出的顺序重新编号，usage 则是把 Claude 的累计计数映射为互不重叠的输入、缓存读取、缓存写入和输出计数。`tool_use` 消息会立即结束调用；其他消息则等待 `result` 行，由它决定成功或失败代码。

</details>

-----

<a id="further-exploration"></a>
## 延伸阅读

- [dsh-llm](../llm/README.zh.md) — 该适配器注册到的 LLM 服务及其发出的流式词汇。
- [dsh-web-search-claude-code](../../web/web-search-claude-code/README.zh.md) — 通过同一个无头 Claude Code 提供网页搜索的同级包。
- [dsh-subagent-claude-code](../../subagent/subagent-claude-code/README.zh.md) — 把任务委派给同一个无头 Claude Code 的同级包。
- [生成的配置目录](../../../docs/config-catalog.zh.md#deepseek-aidsh-llm-claude-code) — 所有可接受的配置字段及其源码声明。

-----

<a id="model-experience"></a>
## 模型体验

### 通过 Claude Code 的提供方请求

#### 模型看到什么

Claude 收到的系统提示词由一段说明转录约定的简短文字加上 DSH 系统提示词（开头的 system 消息，否则是一次性的 `GenerateOptions.system`）组成；stdin 中是一条 stream-json 用户消息，对话按“每个元素一个文本块”排列，包含 `<user>`、`<assistant>`（可见文本加带原始 JSON 参数的 `<tool_call id name>` 元素）、`<tool_result id name [error]>` 和 `<developer>` 轮次，末尾不追加任何块（“继续”指令在系统提示词前言中）。消息文本会被转义，内容无法伪造这些元素。更早轮次的推理、后续的 system 消息以及工具变更块都不会被渲染；图片和文件以文本占位符形式到达。请求的完整工具列表作为原生 `mcp__dsh__<name>` 工具暴露，Claude 工具名规则不接受的名称会得到确定性别名；Claude 自带工具、设置以及用户的全局 `CLAUDE.md` 对本次运行都不可用。

#### Token 影响

每次调用都会在本次运行所认证账户（从 DSH 登录的账户，其次是已保存凭据，再其次是 Claude Code 自己的登录）的订阅上把完整转录作为输入重新发送，由 Claude 自己的分词器计数，另加转录说明、标签和工具定义的少量固定开销。usage 以互不重叠的输入、缓存读取、缓存写入和输出计数返回，思考 token 单独作为 `reasoningTokens` 报告。

#### KV 缓存影响

每次调用都会重建转录，只有在较早消息未变时其前缀才保持字节稳定：追加轮次可复用 Claude Code 的提示缓存，而压缩或分叉会改写前缀，缓存从变化处重新开始。

### 提供方响应

#### 模型看到什么

Claude 的文本、非空思考和 `tool_use` 块按首次发出的顺序变成 harness 的文本、推理和工具调用块；始终为空的思考块会被丢弃。工具调用携带 Claude 的 id、DSH 工具名（别名已映射回来）和 Claude 的原始 JSON 参数。运行在第一条以 `tool_use` 结束的消息处停止，因此只记录该消息的内容，工具由 DSH 的循环执行。

#### Token 影响

生成的内容只有在循环记录之后才会影响后续输入，随后会被重新渲染进下一份转录；推理内容不会出现在后续转录中，因此不增加后续输入。

#### KV 缓存影响

记录下来的响应内容追加到下一份转录，不改变其较早的前缀；省略推理的渲染在每次调用中都一致，因此不会使可复用前缀失效。

## 已知限制与延后工作

<a id="known-limitations-and-deferred-work"></a>

这些限制说明了适配器何时不适合使用，它们是当前包的约束。

- **仅文本输入** — 该路由不声明图片输入；图片和文件以文本形式到达。
- **没有 `temperature` 或 `stop`** — `claude -p` 两者都不提供，因此这些请求字段被忽略；`maxTokens` 仅通过 `CLAUDE_CODE_MAX_OUTPUT_TOKENS` 生效。
- **依赖用户的 `claude` 可执行文件和登录** — 登录缺失或过期时，调用以 `AUTH` 失败。子进程接缝会清除形似凭据的环境变量，因此只使用从 DSH 登录的账户、Claude Code 保存在磁盘上的登录，或由 `credential` 选定的已保存凭据。
- **登录会替换该账户，且需要文件存储** — 再次登录某个邮箱会替换该账户的目录，若有正在运行的 Claude Code 占用其中的文件则会失败；把登录保存在钥匙串中的平台不受支持，隐私窗口启动器则是仅针对 Chrome、Edge 或 Firefox 的批处理文件或 shell 脚本。
- **设为默认只影响新进程，且需要文件存储** — 正在运行的 Claude Code 可能保留旧登录，或在刷新时把它写回；切换要求登录保存在 `.credentials.json` 文件中（而非钥匙串），并会拒绝不是有效 JSON 的默认设置文件。
- **受订阅速率限制** — 每次调用都是一条 Claude 消息，所以配额和速率限制失败会表现为 `QUOTA` 或 `RATE_LIMIT`。
- **进程启动开销** — 每次调用都会启动一个 `claude` 进程（有工具时还有一个 Node MCP 桩），所以每次调用在首个 token 之前都有固定的启动延迟。
- **stream-json 格式不是带版本的契约** — Claude Code 的某个版本若改变它，调用可能以 `PROVIDER_ERROR` 失败或返回空内容。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>面向维护者的工作背景——点击展开</summary>

无。

</details>
