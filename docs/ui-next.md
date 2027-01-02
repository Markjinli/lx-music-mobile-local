# 界面风格模块（ui-next）

支持三种界面风格，全部集中在 `src/ui-next/`：

- **默认界面**：原有经典界面
- **新版界面**：歌单 / 热门 / 搜索 / 我的
- **简洁大字版**：长辈模式，只保留听过的歌、搜索和播放

## 如何切换

- 任意界面：设置 → 基本设置 → 界面风格 → 选择「默认界面 / 新版界面 / 简洁大字版」
- 新版界面：我的 → 界面风格 → 选择；也可以进入「我的 → 设置 → 基本设置」
- 简洁大字版：搜索页右上角设置 → 其他设置 → 基本设置 → 界面风格；也可先切回经典/新版再进入设置
- 开关保存在 `common.useNewUi`、`common.useElderUi`，默认均为 `false`（经典界面），实时生效，无需重启。
- 未开启时，新界面代码不会被渲染；旧版界面和播放核心保持原样。

## 目录结构

新界面全部放在 `src/ui-next/`，不改原生路由、不改 Android 原生代码、不新增 npm 依赖：

```
src/ui-next/
  uiMode.ts                 界面风格判断与切换（classic / modern / elder）
  Home.tsx                  新版 Home 外壳：四个 Tab、底部迷你播放器与 TabBar、全局 overlay
  theme.ts                  从现有主题派生新界面配色
  utils.ts                  歌曲/时间/封面等格式化工具
  hooks.ts                  列表歌曲、列表数量、稍后再播、来源名称等 hooks
  actions.ts                播放在线歌曲/榜单/歌单、收藏、稍后播放、加入歌单等核心动作
  components/               封面、图标按钮、歌曲行、底部弹层、歌曲菜单等共享组件
  screens/                  PlaylistScreen / HotScreen / SearchScreen / MineScreen
  overlays/                 PlayerOverlay / QueueSheet / MoreSheet / SubPageOverlay / OnlineDetailOverlay
  settings/UiMode.tsx       插入经典设置页的开关
  elder/                    简洁大字版
    ElderHome.tsx           壳层：听过的歌 / 搜索 / 播放页、底部 Dock、设置浮层
    theme.tsx               配色、字体档位与缩放
    history.ts              听过的歌本地历史（最近 200 首，按今天/昨天/更早分组）
    useElderSearch.ts       聚合搜索单曲
    useElderSettings.ts     字体档位与深色模式持久化
    components.tsx          大卡片、开关、进度条等大字版组件
    HistoryPage.tsx / SearchPage.tsx / PlayerPage.tsx / Dock.tsx / SettingsOverlay.tsx
```

## 功能语义

- 在线列表点单曲：加入试听列表（`default`）并播放。
- 在线歌单 / 榜单「播放全部」：复制到临时列表（`temp`）播放。
- 「稍后播放」仍走原有的 `tempPlayList` 最高优先级队列，下一首优先消耗。
- 播放队列面板展示当前列表、即将播放、稍后播放；第一版只读展示，支持移除/清空稍后播放。
- 歌单详情支持播放全部、多选（稍后播放/加入歌单/移出）、歌曲菜单（稍后播放/收藏/加入歌单/移除等）。
- 热门页使用真实榜单、歌单广场与搜索接口；歌单/榜单详情支持播放全部、收藏、分页。
- 新版搜索页始终展示搜索历史与热门搜索，并记录搜索历史；经典页面里的「显示热门搜索 / 显示搜索历史」开关仍只作用于经典搜索页。
- 我的页：当前音源、稍后播放、本地音乐管理、数据同步、备份与恢复、设置、软件更新、关于、界面风格。
- 子页面直接复用原设置页组件（LocalMusic/Source/Sync/Backup/Version/About 与设置列表），因此原有能力与行为保持不变。
- 全屏播放页使用真实的播放状态、进度拖动、歌词（`useLrcSet`/`useLrcPlay`）、播放模式、收藏、稍后播放、加入歌单、评论跳转与更多面板。

### 简洁大字版

- 听过的歌：单独保存最近 200 首播放历史，按今天 / 昨天 / 更早分组；首次播放会加入历史。
- 搜索历史保留最近 15 条，可单条删除或清空。简洁大字版搜索改为分批显示。首批歌曲返回后即可播放，后续结果去重追加，每个平台最多等待 5 秒。开启调试模式可查看各平台耗时。切换页面后保留滚动位置。 首批返回前保留旧结果，全部平台请求失败才提示「搜索失败」。
- 简洁大字版支持在歌单中点「管理」删除听歌记录。界面与歌词字号可分别选择小、中、大、特大，歌词可提前显示 2、3 或 4 行。
- 播放：中央大按钮切换播放/暂停并切到播放页（64px 圆形，只保留 28px 图标：暂停为两条细圆角竖条，播放为三角形）；播放页展示真实封面、歌名、歌手、专辑与播放状态（无卡片边框），中间显示 滚动歌词（上一句半透明、当前句加粗加大、后续 2 至 4 句可选），底部用胶囊工具条提供上一首、顺序播放 / 单曲循环、下一首。
- 调试模式：原版「设置 → 播放设置」开启后，播放链接加载期间在屏幕下方悬浮显示当前音源、音乐平台、已等待秒数和 5 秒自动切换倒计时；当前平台全部音源失败后显示跨平台查找状态；关闭「自动切换音源」时隐藏播放提示，搜索耗时仍可查看。
- 设置：界面与歌词独立四档字号、提前显示行数、深色模式；其余原有详细设置收在「其他设置」，直接复用现有设置页。
- 从歌单或搜索结果点歌：复制到临时列表播放，不修改试听列表和我的歌单。

## 跟随上游更新

只改动了 4 个已有文件，且都是很小的接入点；合并上游时先接受上游版本，再补回这些行即可：

1. `src/config/defaultSetting.ts`：`'common.useNewUi': false`、`'common.useElderUi': false`
2. `src/types/app_setting.d.ts`：两个字段的 boolean 类型
3. `src/screens/Home/index.tsx`：
   - 引入 `NextHome`、`ElderHome` 与 `useUiMode`
   - 读取 `const uiMode = useUiMode()`
   - 启动自动打开播放详情时增加 `!useNewUi && !useElderUi` 条件
   - 根据 `uiMode` 返回 `<ElderHome />` 或 `<NextHome />`
4. `src/screens/Home/Views/Setting/settings/Basic/index.tsx`：import 并渲染 `<UiMode />`

如果上游调整了设置页组件路径，只需同步修改 `src/ui-next/overlays/SubPageOverlay.tsx` 中的 import；播放、列表、搜索、音源、同步等逻辑均直接调用现有 core/store 接口，不复制上游业务核心。

新界面没有新增原生路由。全屏播放页、歌单/榜单详情、队列与设置子页都在 Home 内做 overlay；因此不需要改 `navigation/`、`registerScreens.tsx` 或 Android 工程。若未来需要从原生通知/外部入口强制打开新播放页，需要再单独设计原生入口，目前保持经典播放页路由不动。

## 构建

需要 Java 17、Node（仓库 `.nvmrc`）、Android SDK platform 36、build-tools 35.0.0、NDK 26.1.10909125、CMake 3.22.1；`android/local.properties` 指向 SDK（已忽略，不入库）。

```bash
# 本地调试
cd android
./gradlew assembleDebug

# 正式包（密钥不入库；使用现有私密备份或 keystore.properties / -PMYAPP_UPLOAD_* 参数）
./gradlew assembleRelease --no-daemon \
  -Dorg.gradle.jvmargs="-Xmx2400m -XX:MaxMetaspaceSize=768m" \
  -PMYAPP_UPLOAD_STORE_FILE=/path/to/lx-music-release.jks \
  -PMYAPP_UPLOAD_KEY_ALIAS=lx-music \
  -PMYAPP_UPLOAD_STORE_PASSWORD=... \
  -PMYAPP_UPLOAD_KEY_PASSWORD=...
```

正式版必须使用原始签名密钥，才能直接覆盖安装已有 M音乐；发布流程与 `docs/build-and-signing.md` 一致：同步更新 `package.json` 的 `version`/`versionCode`、`publish/version.json`、`CHANGELOG.md`、`publish/changeLog.md`，再推送到 `master` 由 CI 发布。
