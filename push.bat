@echo off
setlocal
set MSG=%*
if "%MSG%"=="" set MSG=Update MYP Mathematics Socratic Trainer
git add .
git commit -m "%MSG%"
git push origin main
pause
