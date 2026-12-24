# Vercel 账号 2FA（TOTP）启用记录

- 启用时间：2026-12-24（Vercel 强制要求 2027-01-20 前完成，否则影响登录）
- 账号：ipedmond9951@gmail.com；团队 ipedmond9951-8331s-projects
- 方式：Authenticator App (TOTP) + Passkey 未启用；恢复码 6 个
- 状态：Authentication 页显示 `Two-Factor Authentication / Active`、`Authenticator App (TOTP) / Enrolled`，截止提醒已消失

## 凭据存放（不在仓库内）
- 本机私密文件：密钥已于 2026-12-24 导入用户自己的 1Password/Authenticator App 后从本机删除；本机只保留 `~/.secrets/vercel-2fa/recovery-codes.txt`（600），含 6 个一次性恢复码
- 代码生成：`python3 scripts/vercel-totp.py`（本机已无密钥，需先设 `VERCEL_TOTP_SECRET` 环境变量；日常取码直接用手机/1Password 里的条目）
- **建议**：已导入 1Password/Authenticator App 并核对过 6 位码与脚本输出一致（795621）；恢复码另需离线保存

## 风险与回滚
- 密钥现在只存在用户自己的 1Password/Authenticator；本机只留恢复码。密钥设备全丢且恢复码也丢时，只能走邮箱 Start recovery 流程
- 更换手机/密钥：Authentication 页 `Replace` 重新扫码即可；`More options` 可重新生成恢复码
- 本次为只读查询 + 一次账号安全设置变更，未动团队/项目/域名任何配置
