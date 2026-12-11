# 二房东经营台账 · 微信小程序

把 Excel 台账搬进微信小程序：录入房源、收入、支出，月度/年度汇总、回本分析、总览看板全部自动计算。

> 本仓库**只包含小程序前端**。数据存储依赖一个 Java + Spring Boot + MySQL 的后端服务（不在本仓库内），
> 接口约定见下方 [后端接口约定](#后端接口约定)，可按此自行实现或对接已有服务。

## 功能

| 模块 | 说明 |
| --- | --- |
| 看板 | 关键指标卡、按年份查看每月收入/利润对比、房源回本进度（已退租房源沉底并灰度区分） |
| 收入 | 按月录入房源租金与其他收入（支持负数），按月份/房源筛选 |
| 支出 | 按月录入支出类型与金额（物业费、水电燃气、维修、中介佣金、保洁、押金、其他、自定义） |
| 汇总 | 月度汇总 / 年度汇总 / 全房源收入汇总，可按房源筛选 |
| 回本分析 | 每套房的回本状态、进度、首次回本月、累计收支与总结余 |
| 房源管理 | 新增 / 编辑 / 删除房源（删除会连带删除其收入与支出记录） |
| 协作管理 | 管理员生成邀请卡片，成员加入后共用同一套台账数据；成员可退出 |
| 数据管理 | 导出 JSON 备份（写入文件 + 复制到剪贴板）、导入 JSON 恢复、清空数据 |

### 业务规则

- **回本判定**：`累计利润 >= 装修总投入` 即为已回本；利润 = 收入 − 支出，收入 = 实收租金 + 其他收入。
- **出租月数**：从「投入使用日期」算到本月；已退租 / 闲置房源算到其最后一个收租月，不计空置期。
- **已退租房源**：在各类列表中统一排在末尾并灰化显示；新建收入 / 支出时不可选，编辑历史记录时仍保留原房源。

## 目录结构

```
wechat-ledger/
├── .gitignore
├── README.md
├── project.config.json          # 开发者工具项目配置（含 AppID）
├── project.private.config.json  # 本机个人配置，已忽略，不上传
└── miniprogram/
    ├── app.js / app.json / app.wxss
    ├── sitemap.json
    ├── pages/
    │   ├── dashboard/     # 看板（tabBar 首页）
    │   ├── income/        # 收入列表（tabBar）
    │   ├── expense/       # 支出列表（tabBar）
    │   ├── summary/       # 汇总（tabBar）
    │   ├── mine/          # 我的（tabBar）
    │   ├── houses/        # 房源管理
    │   ├── house-edit/    # 房源新增 / 编辑
    │   ├── income-edit/   # 收入新增 / 编辑
    │   ├── expense-edit/  # 支出新增 / 编辑
    │   ├── payback/       # 回本分析
    │   ├── data/          # 数据管理（备份 / 恢复 / 清空）
    │   ├── collab/        # 协作管理
    │   ├── invite/        # 邀请落地页
    │   └── login/         # 早期版本遗留页，未在 app.json 注册
    └── utils/
        ├── config.example.js  # 配置模板（复制为 config.js 使用）
        ├── config.js          # 私有配置，已被忽略，不上传
        ├── store.js           # 网络请求、登录、token 与全部业务接口
        ├── calc.js            # 汇总 / 回本 / 出租时长等计算
        └── format.js          # 金额、百分比、月份、时长格式化
```

## 快速开始

### 1. 导入项目

用「微信开发者工具」导入本仓库根目录，填入自己的小程序 AppID（无 AppID 可选测试号）。

### 2. 生成本地配置

`miniprogram/utils/config.js` 含私有信息，未纳入版本库，需要自己创建：

```bash
cp miniprogram/utils/config.example.js miniprogram/utils/config.js
```

然后按需修改 `API_BASE`：

- 开发者工具调试：`http://127.0.0.1:8080/api`
- 真机预览：改成电脑的局域网 IP，例如 `http://192.168.1.10:8080/api`
- 线上：`https` 域名，并在小程序后台「开发管理 → 服务器域名」加入 request 合法域名

### 3. 编译运行

首次编译建议在开发者工具「详情 → 本地设置」勾选 **不校验合法域名、web-view、TLS 版本以及 HTTPS 证书**，
否则本地 http 接口会被拦截。

## 后端接口约定

所有业务接口都需要 `Authorization: Bearer <token>`；`401` 时小程序会自动重新 `wx.login` 换取 token 并重试一次。

### 鉴权

| 方法 | 路径 | 请求体 | 返回 |
| --- | --- | --- | --- |
| POST | `/auth/login` | `{ code, devUserId }` | `{ token, user }` |

### 数据（`GET` 返回数组）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET / POST | `/houses` | 房源列表 / 新增房源 |
| PUT / DELETE | `/houses/{id}` | 更新 / 删除房源（`id` 为文档 id） |
| GET / POST | `/incomes` | 收入列表 / 新增收入 |
| PUT / DELETE | `/incomes/{id}` | 更新 / 删除收入 |
| GET / POST | `/expenses` | 支出列表 / 新增支出 |
| PUT / DELETE | `/expenses/{id}` | 更新 / 删除支出 |
| DELETE | `/data` | 清空当前台账数据 |

### 多人协作

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/workspace/current` | 当前工作区信息 |
| POST | `/workspace/invite` | 生成邀请 token |
| GET | `/workspace/invite/{token}` | 预览邀请（加入前确认） |
| POST | `/workspace/join` | 以 `{ token }` 加入工作区 |
| POST | `/workspace/leave` | 退出工作区 |
| DELETE | `/workspace/members/{userId}` | 移除成员（管理员） |

## 数据模型

**房源 `house`**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 文档 id，用于更新 / 删除 |
| `code` | string | 房源 ID（业务唯一键，收入/支出通过它关联房源） |
| `name` | string | 房源名称 |
| `address` | string | 地址 |
| `area` | number | 面积（㎡） |
| `layout` | string | 户型 |
| `startDate` | string | 投入使用日期，`YYYY-MM-DD` |
| `investment` | number | 装修总投入 |
| `status` | string | `在租` / `已退租` / `闲置` |
| `notes` | string | 备注 |

**收入 `income`**：`id`、`month`（`YYYY-MM`）、`houseCode`、`rent`（实收租金）、`otherIncome`（其他收入，可为负）、`notes`

**支出 `expense`**：`id`、`month`（`YYYY-MM`）、`houseCode`、`category`、`amount`、`notes`

## 关于隐私

- `miniprogram/utils/config.js`、`project.private.config.json` 已在 `.gitignore` 中屏蔽，不会上传。
- `project.config.json` 中包含小程序 AppID。AppID 本身不能用于登录或发布（还需要 AppSecret 和成员权限），
  但如果你不想公开归属信息，可以把 `appid` 改成 `"touristappid"` 后再提交。
- 后端源码、数据库导出、`.env`、备份 JSON 等请勿放在本仓库。
