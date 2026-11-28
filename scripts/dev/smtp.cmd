@echo off
set PATH=C:\Program Files\nodejs;%PATH%
cd /d D:\opencode\smtp-test
node server.mjs > smtp-server.log 2>&1
