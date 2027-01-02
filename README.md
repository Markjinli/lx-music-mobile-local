<p align="center"><a href="https://github.com/lyswhut/lx-music-mobile"><img width="200" src="https://github.com/lyswhut/lx-music-mobile/blob/master/doc/images/icon.png" alt="lx-music logo"></a></p>

<h1 align="center">M音乐 移动版</h1>

<p align="center">
  <a href="https://github.com/lyswhut/lx-music-mobile/releases"><img src="https://img.shields.io/github/release/lyswhut/lx-music-mobile" alt="Release version"></a>
  <a href="https://github.com/lyswhut/lx-music-mobile/actions/workflows/release.yml"><img src="https://github.com/lyswhut/lx-music-mobile/workflows/Build/badge.svg" alt="Build status"></a>
  <a href="https://github.com/lyswhut/lx-music-mobile/actions/workflows/beta-pack.yml"><img src="https://github.com/lyswhut/lx-music-mobile/workflows/Build%20Beta/badge.svg" alt="Build status"></a>
  <a href="https://github.com/facebook/react-native"><img src="https://img.shields.io/github/package-json/dependency-version/lyswhut/lx-music-mobile/react-native/master" alt="React native version"></a>
  <!-- <a href="https://github.com/lyswhut/lx-music-mobile/releases"><img src="https://img.shields.io/github/downloads/lyswhut/lx-music-mobile/latest/total" alt="Downloads"></a> -->
  <a href="https://github.com/lyswhut/lx-music-mobile/tree/dev"><img src="https://img.shields.io/github/package-json/v/lyswhut/lx-music-mobile/dev" alt="Dev branch version"></a>
  <!-- <a href="https://github.com/lyswhut/lx-music-mobile/blob/master/LICENSE"><img src="https://img.shields.io/github/license/lyswhut/lx-music-mobile" alt="License"></a> -->
</p>

<p align="center">一个基于 React Native 开发的音乐软件</p>

---

## Fork 说明

本仓库是 [lyswhut/lx-music-mobile](https://github.com/lyswhut/lx-music-mobile) 的 Fork 版本，当前基于原版 **v1.9.5**，版本号 **1.9.5.270102.15**。

**与原版的差异：**

- **新增「本地音乐」功能**：在设置中可选择本地文件夹并扫描音频文件，自动创建"本地音乐"列表，支持完整标签信息读取，缺失信息自动用占位数据填充。
- **可切换界面风格**：在「设置 → 基本设置 → 界面风格」或「我的 → 界面风格」切换；提供经典界面、新版界面（歌单 / 热门 / 搜索 / 我的、迷你播放条、全屏播放页与播放队列）和简洁大字版（听过的歌 / 搜索 / 播放）；详见 [docs/ui-next.md](docs/ui-next.md)。
- 简洁大字版支持在歌单中点「管理」删除听歌记录。界面与歌词字号可分别选择小、中、大、特大，歌词可提前显示 2、3 或 4 行。
- **简洁大字版播放页**：列表和播放页支持显示真实封面；播放页去掉卡片边框、展示 滚动歌词（上一句半透明、当前句加粗加大、后续 2 至 4 句可选），底部使用胶囊工具条放置上一首 / 播放模式 / 下一首；Dock 中央播放按钮按 Demo 复刻（64px 圆形、28px 细条暂停图标 / 三角播放图标，无文字）。
- 简洁大字版搜索改为分批显示。首批歌曲返回后即可播放，后续结果去重追加，每个平台最多等待 5 秒。开启调试模式可查看各平台耗时。 首批返回前保留旧结果，全部平台请求失败才提示「搜索失败」。
- 启动窗口使用深灰底色，简洁大字版在读取主题后显示首页。搜索框新增历史匹配和在线联想，点选建议直接搜索。
- 权限检测和歌曲下载目录仅保留在原版「基本设置」中，简洁大字版可从「其他设置」进入。再次播放时优先读取已下载的歌曲，找不到文件时再联网。
- **播放时自动下载**：默认开启，可在「设置 → 播放设置」关闭；在线歌曲开始播放时默认保存到 `Music/M音乐`（文件名按「歌名 - 歌手」等设置生成，已存在则跳过）。
- **播放音源自动切换**：默认开启，可在「设置 → 播放设置」关闭；每个音源最多等待 5 秒，失败后依次切换下一个音源；全部音源失败后，在其他音乐平台查找同名同歌手歌曲继续播放，找不到时提示「加载失败」。
- **调试模式**：在「设置 → 播放设置」开启后，加载歌曲链接时在屏幕下方悬浮显示当前尝试的音源、音乐平台、已等待时间和自动切换倒计时；全部音源失败后会显示跨平台查找状态（播放提示仅在开启「自动切换音源」时生效）。
- **内置更新修复**：更新安装包按版本号单独保存，下载前清理旧文件并校验 HTTP 状态与文件大小，避免再次安装到旧版本 APK。
- **预置自定义音源**：启动时确保 7 个内置自定义源存在；内置脚本有变化时**原地更新**（保持 id 不变，不会影响已选中的音源），用户自己导入的音源不受影响。内置源被删除后会在下次启动时重新加入。已下架的「聚合API接口 (CF)」会在升级启动时自动移除。
- **GitHub 加密备份歌单**：在备份与恢复页登录 GitHub，将歌单加密上传到私密仓库 `lx-music-playlist-backup`。
- **应用内更新**读取本仓库 GitHub Releases。
- **安装权限** 在「设置 → 软件更新」查看未知来源安装权限状态并打开系统设置。
- **App 名称**：显示名为「M音乐」，与原版区分。
- 功能实现尽量保持低侵入性，大部分为新增代码，便于后续跟随上游更新。

**改动文件清单：**

| 类型 | 文件 | 说明 |
|---|---|---|
| ➕ 新增 | `src/core/localMusic.ts` | 扫描核心逻辑：文件夹扫描、元数据读取、调用现有 API 创建列表 |
| ➕ 新增 | `src/ui-next/` | 可切换界面风格模块：新版界面 + 简洁大字版（长辈模式） |
| ➕ 新增 | `src/core/music/autoSource.ts` | 播放音源自动重试：每源 5 秒超时，全部失败后查找其他平台同名同歌手歌曲 |
| ➕ 新增 | `src/core/music/autoSourceDebug.ts` | 音源自动切换调试状态事件 |
| ➕ 新增 | `src/ui-next/AutoSourceDebugOverlay.tsx` | 底部悬浮调试通知（当前音源、平台、等待时间与切换倒计时） |
| ➕ 新增 | `src/core/autoDownload.ts` | 播放时自动下载在线歌曲 |
| ➕ 新增 | `src/screens/Home/Views/Setting/settings/Player/AutoFeatures.tsx` | 播放设置中的「自动下载」「自动切换音源」「调试模式」开关 |
| ➕ 新增 | `src/screens/Home/Views/Setting/settings/LocalMusic/index.tsx` | 设置页 UI：文件夹选择器、扫描按钮、进度条 |
| ✏️ 修改 | `src/config/defaultSetting.ts` | 添加本地音乐、界面风格、自动下载、自动切换音源、调试模式默认值 |
| ✏️ 修改 | `src/types/app_setting.d.ts` | 添加本地音乐、界面风格、自动下载、自动切换音源、调试模式字段类型 |
| ✏️ 修改 | `src/screens/Home/index.tsx` | 根据界面风格渲染经典 / 新版 / 简洁大字版，并挂载调试悬浮通知 |
| ✏️ 修改 | `src/screens/PlayDetail/index.tsx` | 挂载调试悬浮通知（经典播放详情页） |
| ✏️ 修改 | `src/screens/Home/Views/Setting/settings/Basic/index.tsx` | 插入界面风格选择组件 |
| ✏️ 修改 | `src/core/music/online.ts` | 在线播放地址获取改为走自动切换音源逻辑 |
| ✏️ 修改 | `src/core/player/player.ts` | 获取到播放地址后自动触发下载；加载失败时不再重复整轮重试 |
| ✏️ 修改 | `src/screens/Home/Views/Setting/settings/Player/index.tsx` | 插入播放设置中的自动功能开关 |
| ✏️ 修改 | `src/screens/Home/Views/Setting/Main.tsx` | +3 行：注册 LocalMusic 设置项 |
| ✏️ 修改 | `src/screens/Home/Views/Setting/Vertical/Main.tsx` | +3 行：注册 LocalMusic 渲染 |
| ✏️ 修改 | `src/lang/zh-cn.json` | 添加本地音乐、界面风格、自动播放与调试模式相关中文文本 |
| ✏️ 修改 | `src/lang/en-us.json` | 添加本地音乐、界面风格、自动播放与调试模式相关英文文本 |
| ✏️ 修改 | `src/lang/zh-tw.json` | 添加本地音乐、界面风格、自动播放与调试模式相关繁体中文文本 |

**Fork 地址：** https://github.com/Markjinli/lx-music-mobile-local

---

## 下载

> APK 由 GitHub Actions 自动构建，使用正式签名（M音乐）。安装前需先卸载原版 LX Music。

| 版本 | 下载 |
|---|---|
| 最新版（支持本地音乐） | [Releases 页面](https://github.com/Markjinli/lx-music-mobile-local/releases) |
| 原版（无本地音乐功能） | [原版 Releases](https://github.com/lyswhut/lx-music-mobile/releases) |

---

## 说明

所用技术栈：

- React Native
- Redux

已支持的平台：

- Android 5 及以上

***注：目前没有计划支持 iOS 和 HarmonyOS NEXT**。*<br>
*桌面版项目地址：<https://github.com/lyswhut/lx-music-desktop>*<br>
*LX Music 项目发展调整与新项目计划：https://github.com/lyswhut/lx-music-desktop/issues/1912*

软件变化请查看[更新日志](https://github.com/lyswhut/lx-music-mobile/blob/master/CHANGELOG.md)。

软件下载请查看 [GitHub Releases](https://github.com/lyswhut/lx-music-mobile/releases)。

使用常见问题请参阅[移动版常见问题](https://lyswhut.github.io/lx-music-doc/mobile/faq)。

目前本项目的原始发布地址只有 [**GitHub**](https://github.com/lyswhut/lx-music-mobile/releases)，其他渠道均为第三方转载发布，与本项目无关！

为了提高使用门槛，本软件内的默认设置、UI 操作不以新手友好为目标，所以使用前建议先根据你的喜好浏览调整一遍软件设置，阅读一遍[音乐播放列表机制](https://lyswhut.github.io/lx-music-doc/mobile/faq/playlist)。

### 数据同步服务

从 v1.0.0 起，我们发布了一个独立的[数据同步服务](https://github.com/lyswhut/lx-music-sync-server#readme)。如果你有服务器，可以将其部署到服务器上作为私人多端同步服务使用，详情看该项目说明。

## 贡献代码

本项目欢迎 PR，但为了 PR 能顺利合并，需要注意以下几点：

- 对于添加新功能的 PR，建议在提交 PR 前先创建 Issue 进行说明，以确认该功能是否确实需要；
- 对于修复 bug 的 PR，请提供修复前后的说明及重现方式；
- 对于其他类型的 PR，则适当附上说明。

贡献代码步骤：

1. 参照[源码使用方法](https://lyswhut.github.io/lx-music-doc/mobile/use-source-code)设置开发环境；
2. 克隆本仓库代码并切换至 `dev` 分支进行开发；
3. 提交 PR 至 `dev` 分支。

<!--
## 用户界面

<p><img width="100%" src="https://github.com/lyswhut/lx-music-mobile/blob/master/doc/images/app.png" alt="lx-music mobile UI"></p> -->

## 项目协议

本项目基于 [Apache License 2.0](https://github.com/lyswhut/lx-music-mobile/blob/master/LICENSE) 许可证发行，以下协议是对于 Apache License 2.0 的补充，如有冲突，以以下协议为准。

---

*词语约定：本协议中的“本项目”指 LX Music（洛雪音乐）移动版项目；“使用者”指签署本协议的使用者；“官方音乐平台”指对本项目内置的包括酷我、酷狗、咪咕等音乐源的官方平台统称；“版权数据”指包括但不限于图像、音频、名字等在内的他人拥有所属版权的数据。*

### 一、数据来源

1.1 本项目的各官方平台在线数据来源原理是从其公开服务器中拉取数据（与未登录状态在官方平台 APP 获取的数据相同），经过对数据简单地筛选与合并后进行展示，因此本项目不对数据的合法性、准确性负责。

1.2 本项目本身没有获取某个音频数据的能力，本项目使用的在线音频数据来源来自软件设置内“自定义源”设置所选择的“源”返回的在线链接。例如播放某首歌，本项目所做的只是将希望播放的歌曲名、艺术家等信息传递给“源”，若“源”返回了一个链接，则本项目将认为这就是该歌曲的音频数据而进行使用，至于这是不是正确的音频数据本项目无法校验其准确性，所以使用本项目的过程中可能会出现希望播放的音频与实际播放的音频不对应或者无法播放的问题。

1.3 本项目的非官方平台数据（例如“我的列表”内列表）来自使用者本地系统或者使用者连接的同步服务，本项目不对这些数据的合法性、准确性负责。

### 二、版权数据

2.1 使用本项目的过程中可能会产生版权数据。对于这些版权数据，本项目不拥有它们的所有权。为了避免侵权，使用者务必在 **24 小时内** 清除使用本项目的过程中所产生的版权数据。

### 三、音乐平台别名

3.1 本项目内的官方音乐平台别名为本项目内对官方音乐平台的一个称呼，不包含恶意。如果官方音乐平台觉得不妥，可联系本项目更改或移除。

### 四、资源使用

4.1 本项目内使用的部分包括但不限于字体、图片等资源来源于互联网。如果出现侵权可联系本项目移除。

### 五、免责声明

5.1 由于使用本项目产生的包括由于本协议或由于使用或无法使用本项目而引起的任何性质的任何直接、间接、特殊、偶然或结果性损害（包括但不限于因商誉损失、停工、计算机故障或故障引起的损害赔偿，或任何及所有其他商业损害或损失）由使用者负责。

### 六、使用限制

6.1 本项目完全免费，且开源发布于 GitHub 面向全世界人用作对技术的学习交流。本项目不对项目内的技术可能存在违反当地法律法规的行为作保证。

6.2 **禁止在违反当地法律法规的情况下使用本项目。** 对于使用者在明知或不知当地法律法规不允许的情况下使用本项目所造成的任何违法违规行为由使用者承担，本项目不承担由此造成的任何直接、间接、特殊、偶然或结果性责任。

### 七、版权保护

7.1 音乐平台不易，请尊重版权，支持正版。

### 八、非商业性质

8.1 本项目仅用于对技术可行性的探索及研究，不接受任何商业（包括但不限于广告等）合作及捐赠。

### 九、接受协议

9.1 若你使用了本项目，即代表你接受本协议。

---

若对此有疑问请 mail to: lyswhut+qq.com (请将 `+` 替换成 `@`)
