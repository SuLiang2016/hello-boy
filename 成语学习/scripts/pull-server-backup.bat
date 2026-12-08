@echo off
rem Windows 计划任务入口：每天拉一次服务器数据库备份到本机（详见 pull-server-backup.sh）
"C:\Program Files\Git\bin\bash.exe" -c "bash /c/suliang/study/hello-boy/成语学习/scripts/pull-server-backup.sh"
