# Fate 圣地巡礼地图

一个非营利的 Fate 系列粉丝网站，在地图上展示：

- **巡礼地**：《Fate/stay night》《Fate/Zero》《Fate/Grand Order》《Fate/strange Fake》中出现过的现实地点，配动画截图、实景照片、人物标签和作品标签
- **博物馆**：收藏英灵相关文物的博物馆，例如收藏《吉尔伽美什史诗》洪水泥板的大英博物馆
- **英灵相关地点**：例如格拉斯顿伯里修道院的“亚瑟王之墓”

此外还有检索（博物馆、作品、人物、圣遗物）、每日测验、收藏，以及简体中文、繁體中文、日本語、English 四种界面语言。

## 两个视角

| | 访客视图 | 编辑视图 |
|---|---|---|
| 地址 | 网站首页 | 网站地址后加 `#/admin` |
| 能做什么 | 浏览、搜索、测验、收藏 | 新增、修改、删除地点、圣遗物、人物、作品和测验题，上传图片 |
| 谁能用 | 所有人 | 只有对本仓库有写入权限的人 |

编辑视图不依赖任何服务器。你在页面上点“保存并发布”时，浏览器会用你的 GitHub 令牌把修改直接提交到本仓库，随后网站自动重新构建，大约 1–3 分钟后访客就能看到。没有写入权限的人即使打开 `#/admin`，也无法修改任何内容。每次修改都会留下一条提交记录，误改时可以在 GitHub 上回退。

### 第一次进入编辑视图

1. 在 GitHub 打开 **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**。
2. **Repository access** 选择 *Only select repositories*，只勾选本仓库。
3. **Permissions → Repository permissions → Contents** 选 *Read and write*，其他保持默认。
4. 生成后复制令牌，打开 `你的网站地址/#/admin`，填入令牌并登录。

令牌只保存在这台设备的浏览器里。请不要在公共电脑上登录；用完可以点“退出登录”，在 GitHub 上也可以随时吊销令牌。登录过的设备会在页面右上角显示“编辑视图”入口，其他访客看不到这个入口。

## 地图

- **天地图**（国家地理信息公共服务平台）：中国大陆访问快，坐标与 GPS 一致，不需要做坐标偏移换算。需要在 [天地图控制台](https://console.tianditu.gov.cn) 免费申请“浏览器端” Key，并绑定你的网站域名。
- **OpenStreetMap**：海外访问快。没有配置天地图 Key 时默认使用它。

配置了天地图 Key 后，时区或浏览器语言为中国大陆的访客默认看到天地图，其他访客默认看到 OpenStreetMap，地图左下角可以手动切换。

## 部署

### 方案 A：GitHub Pages（最简单，免费）

1. 仓库 **Settings → Pages → Build and deployment → Source** 选 *GitHub Actions*。
2. （可选）**Settings → Secrets and variables → Actions → Variables** 新建变量 `TIANDITU_KEY`，填入天地图 Key。
3. 推送到 `main` 分支后会自动构建和发布，地址为 `https://<用户名>.github.io/<仓库名>/`。

GitHub Pages 在中国大陆有时很慢或无法访问，适合先上线试用。

### 方案 B：面向中国大陆访客

把构建产物（`npm run build` 生成的 `dist/` 目录）放到国内的静态网站托管上，例如腾讯云 EdgeOne Pages、腾讯云 COS 静态网站、阿里云 OSS 静态网站。

- **使用中国大陆节点必须办理 ICP 备案**（需要自己的域名，个人非经营性网站可以备案，一般需要 1–3 周）。
- 不想备案的话，可以选这些平台的“中国香港”或“全球（不含中国大陆）”加速区域，不需要备案，大陆访问速度介于两者之间。
- EdgeOne Pages、Cloudflare Pages 这类平台可以直接关联 GitHub 仓库：构建命令填 `npm run build`，输出目录填 `dist`，环境变量填 `VITE_TIANDITU_KEY`、`VITE_GITHUB_REPO`（格式 `用户名/仓库名`）、`VITE_GITHUB_BRANCH`（`main`）。这样编辑视图提交后，这些平台也会自动更新。

## 本地开发

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

`npm run build` 前会自动运行 `npm run check`，检查数据：ID 重复、引用了不存在的人物或作品、坐标越界、图片文件缺失等。有错误时构建会失败，网站不会被错误数据覆盖。

## 数据

所有内容都是 `public/data/` 下的 JSON 文件，可以在编辑视图里改，也可以直接编辑文件：

| 文件 | 内容 |
|---|---|
| `places.json` | 地点。`type` 为 `pilgrim`（巡礼地）、`museum`（博物馆）、`site`（英灵相关地点） |
| `relics.json` | 圣遗物与文物。`kind` 为 `real`（现实文物）或 `lore`（作品设定）；`place` 指向收藏它的地点 |
| `characters.json` | 人物（英灵与御主） |
| `works.json` | 作品 |
| `quiz.json` | 测验题。`opts` 的第一项是正确答案，显示时会打乱顺序 |

每日测验每天按日期从题库里抽 3 道题，同一天所有访客看到的题目相同。题库越大，重复越少。

图片保存在 `public/images/`。编辑视图上传时会把图片压缩到最长边 1200px。删除或替换图片后，旧文件仍留在仓库里，可以定期手动清理。

## 内容注意事项

- **版权**：动画截图的权利属于 TYPE-MOON、Aniplex 等权利方，非营利不等于可以随意使用。请尽量使用自己拍摄的照片或采用 CC 协议的图片（例如 Wikimedia Commons），动画截图少量使用，并在“图片来源”中注明出处。
- **准确性**：示例数据中，“据粉丝考证”的地点（例如神户与冬木市的对应）并非官方设定，已在页面上标出；部分坐标为示意位置。新增内容时请同样标注。
