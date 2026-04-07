@echo off
setlocal

echo ===============================================
echo AgriClaim AI Demo Start (Judge Safe Mode)
echo ===============================================

if not exist "backend\package.json" (
  echo Run this script from the agri-claim-ai root folder.
  exit /b 1
)

set DEMO_MODE=true
call run_agri_claim.bat

