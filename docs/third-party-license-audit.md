# Third-Party License Audit

审计日期：2026-06-05

本审计覆盖 Vigilith 上级目录中的 5 个开源项目，以及本仓库 CI workflow
引用的 GitHub Actions 工具。结论基于本地仓库在下列 commit 的许可证文件、
README 许可说明以及根目录和工作区 package metadata；CI 工具结论基于对应
上游 tag 的 LICENSE 文件。这是一份工程合规记录，不替代专业法律意见。

## 审计原则

- 根许可证不一定覆盖仓库中的所有文件；子目录许可证和单文件声明优先。
- 没有明确许可证的文件视为不可复制。
- Vigilith 当前不复制这 5 个项目的源码、提示词、素材、Logo 或品牌资产。
- 项目名称仅可用于必要的兼容性描述，例如 “adapter for OpenClaw”，并必须
  明确说明该集成非官方、未获背书。
- 即使许可证允许复制，也优先采用独立进程、外部服务、CLI 或自行设计的
  adapter interface。

## 根级许可文件扫描

| 项目 | LICENSE | NOTICE | COPYING | THIRD_PARTY_NOTICES | README / metadata |
| --- | --- | --- | --- | --- | --- |
| Hermes Agent | 有 | 根目录无；子目录有 | 无 | 无 | README、package.json、pyproject.toml 已读取 |
| Node-RED | 有 | 无 | 无 | 无 | README、package.json 已读取 |
| Open Interpreter | 有 | 无 | 无 | 无 | README、pyproject.toml 已读取 |
| OpenClaw | 有 | 子目录有 | 无 | 有 | README、package.json 已读取 |
| Screenpipe | 有 | 无 | 无 | 无 | README、Cargo.toml 及 workspace metadata 已读取 |

5 个项目均有可识别的根许可证，因此没有项目整体被标记为 `UNKNOWN
LICENSE`。但是，任何不在明确许可边界内的单个文件仍必须按 unknown/不可复制
处理。

## 总览

| 项目 | 主要许可证 | 合并到 Vigilith 的结论 | 推荐集成方式 |
| --- | --- | --- | --- |
| Hermes Agent | 根目录 MIT；仓库内存在 Apache-2.0、MIT 和限制性材料 | 不得按“整个仓库 MIT”处理；仅可在逐文件复核后合并明确 MIT/Apache-2.0 内容，但当前不复制 | 非官方 adapter、外部进程或 CLI |
| Node-RED | Apache-2.0 | 法律上可在满足 Apache-2.0 条件后合并；当前优先不复制 | 非官方 adapter、外部服务 |
| Open Interpreter | AGPL-3.0 | 不得合并进当前 MIT 核心仓库 | 独立进程、CLI 或外部服务 |
| OpenClaw | 根目录 MIT；包含第三方 notices 和子目录例外 | 可逐文件复核后合并 MIT 内容，但当前不复制 | 非官方 adapter、外部运行时 |
| Screenpipe | 非 `ee/` 主要为 MIT；Cargo metadata 部分声明 `MIT OR Apache-2.0`；`ee/` 为限制性企业许可证 | 开源核心可逐文件复核；`ee/` 不得合并；仓库整体不得按 MIT 处理 | 非官方 adapter、独立进程或服务 API |

## Hermes Agent

- **项目名：** Hermes Agent
- **本地路径：** `/home/clara/dev/personal/VIGILITH/hermes-agent`
- **审计 commit：** `e2ea648a08265164ef103005d533ed28ec58ceb8`
- **已读取：** 根 `LICENSE`、根 `README.md`、`README.zh-CN.md`、
  `package.json`、`pyproject.toml`，以及仓库内发现的子目录
  `LICENSE`/`NOTICE` 文件。
- **许可证类型：** 根目录和根 package metadata 均声明 MIT。
  `plugins/security-guidance/` 为 Apache-2.0 且带 `NOTICE`；
  `plugins/hermes-achievements/` 和 `skills/creative/humanizer/` 为 MIT；
  `skills/productivity/powerpoint/LICENSE.txt` 是限制性条款，禁止复制、
  衍生和分发。
- **是否允许商用：** 根 MIT 覆盖的内容允许。限制性材料不能按 MIT 商用。
- **是否允许修改：** 根 MIT 覆盖的内容允许；限制性 PowerPoint skill 不允许
  创建衍生作品。
- **是否允许合并到本项目：** 仓库整体不允许直接合并。只有明确处于 MIT 或
  Apache-2.0 边界内的文件，经过逐文件复核并保留声明后才可合并；当前策略是
  不复制。
- **是否要求开源本项目：** MIT 和 Apache-2.0 不要求 Vigilith 整体开源。
- **是否要求保留版权声明：** 是。复制 MIT 内容必须保留版权和许可声明；
  Apache-2.0 内容还需保留适用的版权、专利、商标和归属声明，并标注修改。
- **是否有 NOTICE 要求：** 根目录未发现项目级 NOTICE。
  `plugins/security-guidance/NOTICE` 仅在使用该插件相关内容时必须保留。
- **是否有商标/品牌限制：** 未发现项目级商标授权。不得使用 Hermes/Nous
  的 Logo 或品牌包装 Vigilith，也不得暗示官方关系。
- **对 Vigilith 的建议使用方式：** 仅创建 “adapter for Hermes” 接口，通过
  CLI 或独立进程调用。可总结其运行时组织思想，但不要复制源码、skills 或
  素材，尤其不要使用受限 PowerPoint skill。

## Node-RED

- **项目名：** Node-RED
- **本地路径：** `/home/clara/dev/personal/VIGILITH/node-red`
- **审计 commit：** `37f5719632c5491d0fbeb6ea71560e80acda2bbc`
- **已读取：** 根 `LICENSE`、根 `README.md`、根 `package.json`，并扫描
  仓库内许可命名文件和 package metadata。
- **许可证类型：** Apache License 2.0。根 `package.json` 同样声明
  `Apache-2.0`。
- **是否允许商用：** 是。
- **是否允许修改：** 是。
- **是否允许合并到本项目：** 是，但必须附带 Apache-2.0 许可证、保留适用
  声明，并在修改过的文件中显著标注修改。当前仍优先不复制。
- **是否要求开源本项目：** 否。Apache-2.0 不要求 Vigilith 整体开源。
- **是否要求保留版权声明：** 是。还必须遵守 Apache-2.0 的专利条款。
- **是否有 NOTICE 要求：** 根仓库未发现 NOTICE 文件，因此本次审计没有
  可传播的项目级 NOTICE；以后复制前必须重新检查。
- **是否有商标/品牌限制：** 有。Apache-2.0 第 6 条不授予商号、商标、
  服务标记或产品名称的使用权，仅允许合理描述来源。
- **对 Vigilith 的建议使用方式：** 现有 `adapters/node-red` 仅包含非官方
  外部服务 adapter interface。可借鉴可插拔节点和事件流的架构思想，自行
  实现 Vigilith 契约，不复制节点、编辑器资源或 Logo。

## Open Interpreter

- **项目名：** Open Interpreter
- **本地路径：** `/home/clara/dev/personal/VIGILITH/open-interpreter`
- **审计 commit：** `e00f08e2ed54e97a530326cc2b1a93389bbe5f7c`
- **已读取：** 根 `LICENSE`、根 `README.md`、`pyproject.toml`、
  `docs/legal/license.mdx`，并扫描许可命名文件和 package metadata。
- **许可证类型：** GNU Affero General Public License v3.0。README 标识
  AGPL；`pyproject.toml` 未发现 license 字段。`docs/legal/license.mdx`
  包含桌面应用隐私政策和服务条款，不替代根 AGPL。
- **是否允许商用：** 是，但必须遵守 AGPL-3.0 的完整义务。
- **是否允许修改：** 是，但传播修改版本以及通过网络向用户提供修改版本时，
  会触发相应源码和许可义务。
- **是否允许合并到本项目：** 不允许合并进当前 MIT 核心仓库。只有在项目
  所有者明确接受 AGPL 对组合/衍生作品的义务并重新评估整体许可后才可考虑。
- **是否要求开源本项目：** 如果 Vigilith 复制、修改或形成受 AGPL 覆盖的
  组合/衍生作品，则可能要求相应整体以 AGPL 提供源码；AGPL 第 13 条还覆盖
  修改版本的远程网络交互。独立进程边界用于降低此风险，但仍需法律复核。
- **是否要求保留版权声明：** 是，并需保留许可、无担保声明和适用的交互式
  法律声明。
- **是否有 NOTICE 要求：** 未发现 NOTICE 文件。
- **是否有商标/品牌限制：** 未发现明确商标授权，不得假定获得 Open
  Interpreter 品牌或 Logo 使用权，也不得暗示官方关系。
- **对 Vigilith 的建议使用方式：** 现有 `adapters/open-interpreter` 仅包含
  独立进程 adapter interface。只能作为用户单独安装和运行的 CLI、独立进程
  或外部服务交互；不得复制源码、打包进核心仓库或静态/动态链接进 Vigilith。

## OpenClaw

- **项目名：** OpenClaw
- **本地路径：** `/home/clara/dev/personal/VIGILITH/openclaw`
- **审计 commit：** `5169d19ce8c0ff57356e2cdda7f383780580afc0`
- **已读取：** 根 `LICENSE`、根 `README.md`、根 `package.json`、
  `THIRD_PARTY_NOTICES.md`，以及仓库内发现的子目录 `LICENSE`/`NOTICE`
  文件。
- **许可证类型：** 根目录和根 package metadata 为 MIT。仓库还包含需要
  单独保留的第三方 MIT 声明、Apache-2.0 子目录许可证和设备映射 NOTICE。
- **是否允许商用：** 根 MIT 覆盖的内容允许。
- **是否允许修改：** 根 MIT 覆盖的内容允许。
- **是否允许合并到本项目：** 明确为 MIT 的内容可在逐文件复核、保留版权和
  许可证声明后合并；涉及第三方改编内容时还必须传播对应 notices。当前不复制。
- **是否要求开源本项目：** MIT 和已发现的 Apache-2.0 内容不要求 Vigilith
  整体开源。
- **是否要求保留版权声明：** 是。
- **是否有 NOTICE 要求：** 有 `THIRD_PARTY_NOTICES.md`。若使用其记录的
  改编或第三方部分，必须保留适用声明。设备映射目录另有 `NOTICE.md`。
- **是否有商标/品牌限制：** MIT 不提供明确商标授权。不得使用 OpenClaw
  Logo 或项目名包装 Vigilith，也不得暗示官方产品关系。
- **对 Vigilith 的建议使用方式：** 保持现有非官方 adapter 边界，把
  OpenClaw 视为可替换的外部 agent runtime。只参考架构思想，不复制源码或
  其第三方改编部分。

## Screenpipe

- **项目名：** Screenpipe
- **本地路径：** `/home/clara/dev/personal/VIGILITH/screenpipe`
- **审计 commit：** `027d543a74bb9deea9af2a18158ba2274f12c604`
- **已读取：** 根 `LICENSE.md`、根 `README.md`、根 `Cargo.toml`、
  `ee/LICENSE`、`ee/README.md`、`ee/sdk/LICENSE.md`，并扫描工作区
  `Cargo.toml` 和 `package.json` 的 license 字段。
- **许可证类型：** 根 `LICENSE.md` 明确说明除 `ee/` 外的仓库代码适用
  MIT。部分 Rust workspace metadata 声明 `MIT OR Apache-2.0`，多数 npm
  package 声明 MIT。`ee/` 和 `ee/sdk/` 使用限制性 Screenpipe Enterprise
  License；桌面 Tauri manifest 的 license 字段为空。为保守起见，非 `ee/`
  内容按根 MIT 处理，不依赖未逐文件确认的 Apache-2.0 选项。
- **是否允许商用：** 非 `ee/` MIT 内容允许。`ee/` 生产使用通常需要有效
  企业订阅；SDK 有收入门槛例外，但仍限制再分发、再许可和托管服务，不能按
  开源许可使用。
- **是否允许修改：** 非 `ee/` MIT 内容允许。企业部分只在其限制性条款允许
  的开发、评估、测试或持证范围内允许。
- **是否允许合并到本项目：** 明确的非 `ee/` MIT 内容可在保留声明后逐文件
  合并，但当前不复制。`ee/`、`ee/sdk/` 和许可证字段不明确的内容不得合并。
- **是否要求开源本项目：** MIT 内容不要求。企业许可证不要求开源，但施加
  生产使用、复制和分发限制。
- **是否要求保留版权声明：** 对 MIT 内容是。企业部分必须遵守其完整条款。
- **是否有 NOTICE 要求：** 根目录未发现 NOTICE 或
  `THIRD_PARTY_NOTICES`。以后使用具体 crate/package 前仍需重新检查其依赖
  声明。
- **是否有商标/品牌限制：** 未发现商标授权。不得使用 Screenpipe Logo 或
  品牌包装 Vigilith，也不得暗示官方关系。
- **对 Vigilith 的建议使用方式：** 仅通过非官方 adapter、独立进程或服务
  API 读取用户授权的数据。不得读取、复制、打包或依赖 `ee/` 内容；若未来
  需要企业功能，必须先取得书面商业授权。

## GitHub Actions CI Tooling

- **项目名：** GitHub Actions Checkout
- **上游：** https://github.com/actions/checkout
- **审计 tag：** `v4`
- **审计 ref：** `34e114876b0b11c390a56381ad16ebd13914f8d5`
- **已读取：** 上游 `LICENSE`
- **许可证类型：** MIT License
- **Vigilith 使用方式：** `.github/workflows/ci.yml` 中的
  `actions/checkout@v4`，仅用于 CI 源码 checkout。
- **是否合并源码：** 否。workflow 只引用 action，不复制、修改或再分发其
  源码、素材或品牌资产。

- **项目名：** GitHub Actions Setup Node
- **上游：** https://github.com/actions/setup-node
- **审计 tag：** `v4`
- **审计 ref：** `49933ea5288caeca8642d1e84afbd3f7d6820020`
- **已读取：** 上游 `LICENSE`
- **许可证类型：** MIT License
- **Vigilith 使用方式：** `.github/workflows/ci.yml` 中的
  `actions/setup-node@v4`，仅用于 CI Node.js 环境准备。
- **是否合并源码：** 否。workflow 只引用 action，不复制、修改或再分发其
  源码、素材或品牌资产。

## Vigilith 当前合规状态

- 这 5 个本地项目均不是 Vigilith 的 package dependency。
- 当前所有 adapter 仅为 Vigilith 自行编写的接口占位，不含第三方源码、
  提示词、素材、Logo 或品牌资产。AGPL 项目 Open Interpreter 的 adapter
  明确只允许独立进程、CLI 或外部服务边界。
- 当前没有由这 5 个项目触发的版权或 NOTICE 文本传播义务。
- 当前唯一直接第三方 package dependency 是 TypeScript；CI workflow 另引用
  `actions/checkout@v4` 和 `actions/setup-node@v4` 作为开发工具。详见根目录
  `THIRD_PARTY_NOTICES.md`。
