@echo off
set PATH=C:\Program Files\nodejs;%PATH%
set NG_CLI_ANALYTICS=false
cd /d D:\opencode\jothi-enterprises\apps\admin-web
npm.cmd start -- --port 4201
