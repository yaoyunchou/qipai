# 棋牌室云端网页开单系统

云端网页版棋牌室记账开单系统。

技术栈：**React (Vite)** + **Python FastAPI** + **PostgreSQL**（本地 / Supabase / 宝塔自建库均可）

## 快速启动

> 详细说明、部署与排错见 [code/README.md](code/README.md)

### 1. 首次：配置数据库

**方式 A：本地 Docker（推荐）**

需已安装 Docker Desktop。

```powershell
cd code
.\setup-local-db.ps1
```

会自动：启动 `postgres:15` 容器 → 建表 → 创建 `admin / admin123`。

日常仅启动数据库容器：

```powershell
cd code
.\docker-db.ps1 up    # 启动
.\docker-db.ps1 down  # 停止
```

**方式 B：Supabase 云库**

```powershell
cd code
copy backend\.env.example backend\.env
# 编辑 backend\.env，填入 Supabase DATABASE_URL
.\setup-db.ps1
```

`setup-db.ps1` 会建表并创建默认管理员（`admin` / `admin123`）。

若库中已有报销模块且附件仍是 Base64 存储，需额外执行：

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m scripts.apply_expense_attachment_file
python -m scripts.migrate_expense_attachments
```

若库中已有报销模块但缺少「生活支出」分类，需执行：

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m scripts.apply_expense_category_living
```

若库中还没有陪玩记账表，需执行：

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m scripts.apply_play_companion
```

若库中已有陪玩记账表，但金额仍限制为非负数（输了记不上），需执行：

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m scripts.apply_play_companion_signed_amount
```

若库中还没有陪玩员工角色和陪玩借款表，需执行：

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m scripts.apply_companion_staff
```

若库中还没有借钱还钱表（客人借还款无法记录），需执行：

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m scripts.apply_loan_record
```

### 2. 启动前后端

在 `code/` 目录下：

```powershell
.\start.ps1
```

或双击 `start.cmd`。

| 服务 | 地址 |
|------|------|
| 前端 | http://127.0.0.1:5180 |
| API 文档 | http://127.0.0.1:8000/docs |
| 健康检查 | http://127.0.0.1:8000/health |

按 `Ctrl+C` 可同时停止前后端。

### 默认超管账号

| 环境 | 地址 | 用户名 | 默认密码 |
|------|------|--------|----------|
| 本地开发 | http://127.0.0.1:5180 | `admin` | `admin123` |
| 生产（宝塔） | https://jd.jxfg.top/qipai/ | `admin` | `admin123`（与 `init_admin` 默认一致；若曾改过密码以线上为准） |

> 生产站点另有 `www.jxfg.top`、`jb.jxfgg.com` 两个域名指向同一目录，`jd.jxfg.top` 为主域名。

密码由 `code/backend/scripts/init_admin.py` 创建，默认不传参即为 `admin123`。

**重置 admin 密码**（在对应环境的 `code/backend` 目录、已配置 `.env` 且激活虚拟环境后）：

```powershell
python -m scripts.init_admin 新密码
# 不传参则重置为 admin123
python -m scripts.init_admin
```

生产服务器示例：

```bash
cd /www/server/qipai/code/backend && source .venv/bin/activate && python -m scripts.init_admin
```

### 同步生产数据到本地 Docker 库

本地 `.env` 指向 Docker PostgreSQL 时，一键拉取线上数据 + 附件（会**覆盖**本地 `public` 数据）：

```powershell
cd code
.\sync-prod-to-dev.ps1 --yes
```

或：

```powershell
cd code
backend\.venv\Scripts\python.exe ..\scripts\sync_prod_to_dev.py --yes
```

同步后确认 `.env` 含 `UPLOAD_DIR=uploads`、`UPLOAD_URL_PREFIX=/uploads`，再 `.\start.ps1`。

### 同步生产数据到 Supabase（与线上一致）

本地 `.env` 指向 Supabase 时，一键把**生产库 + 附件**同步过来（会覆盖 Supabase 里 public 数据）：

```powershell
cd code\backend
.\.venv\Scripts\python.exe -m pip install paramiko python-dotenv
cd ..\..
code\backend\.venv\Scripts\python.exe scripts\sync_prod_to_dev.py --yes
```

或：

```powershell
cd code
.\sync-prod-to-dev.ps1 --yes
```

同步后确认 `.env`：

```env
UPLOAD_DIR=uploads
UPLOAD_URL_PREFIX=/uploads
```

### 3. 手动启动（可选）

```powershell
# 后端
cd code\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 前端（另开终端）
cd code\frontend
npm install
npm run dev
```

## 文档

| 文件 | 说明 |
|------|------|
| [需求文档.md](需求文档.md) | **主文档**：角色权限、开单、后台、报表、范围外功能 |
| [借还对账简化与订单纠错](docs/prd/2026-12-14-借还对账简化与订单纠错/借还对账简化与订单纠错.md) | 本轮迭代需求：借钱还钱对账简化、超管改归档金额、股东看订单明细（含截图与验收清单） |
| [code/README.md](code/README.md) | **代码**：完整启动、部署（Vercel / 宝塔）、环境变量 |
| [sql/README.md](sql/README.md) | **数据库**：MySQL 历史脚本 + [Supabase](sql/supabase/README.md) 初始化 |
| [_source.txt](_source.txt) | 源 Word 文档段落提取（对照用） |

## 源文件

- 原始开发文档：`棋牌室云端网页开单系统 · 最终开发文档 (1).docx`（微信文件目录）

## 核心结论（一句话）

纯记账、无计时无收款；四角色（收银员 / 经理 / 股东 / 超管）；前台绿红桌台开单清台；超管管台位与基准价，并可更正已归档订单的实收金额；报表日周月，股东看全店汇总 + 只读订单明细。