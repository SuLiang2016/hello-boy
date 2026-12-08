#!/usr/bin/env bash
# 每天把服务器上最新的数据库备份拉回本机 .server-backups/（保留最近 14 份）。
# 由 scripts/pull-server-backup.bat 经 Windows 计划任务调用，依赖已配好的密钥登录。
# 服务器侧每天 04:00 由 cron 生成 pre-deploy-auto-YYYYMMDD.db（保留 7 天）。
set -e
cd "$(dirname "$0")/../.."
mkdir -p .server-backups
exec >> .server-backups/pull.log 2>&1
echo "---- $(date '+%F %T') 拉取备份"
# 两个来源都拉：启动备份（app-YYYYMMDD.db）和每日 cron 备份（pre-deploy-auto-YYYYMMDD.db）
scp -o ConnectTimeout=15 "ubuntu@123.206.218.112:/opt/hello-boy/data/backup/app-*.db" .server-backups/ || echo "启动备份无可拉取"
scp -o ConnectTimeout=15 "ubuntu@123.206.218.112:/opt/hello-boy/data/backup/pre-deploy-auto-*.db" .server-backups/ || echo "cron 备份无可拉取"
ls -t .server-backups/app-*.db 2>/dev/null | tail -n +15 | xargs -r rm -f
ls -t .server-backups/pre-deploy-auto-*.db 2>/dev/null | tail -n +15 | xargs -r rm -f
echo "本地最新: $(ls -t .server-backups/pre-deploy-auto-*.db 2>/dev/null | head -1)"
