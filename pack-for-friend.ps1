# ============================================================
#  TongueScan 打包脚本（Windows）
#  在项目目录下运行: powershell -ExecutionPolicy Bypass -File pack-for-friend.ps1
#  会生成一个 TongueScan-iOS.zip 文件，直接发给朋友
# ============================================================

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "  ========================================" -ForegroundColor Cyan
Write-Host "    TongueScan 项目打包工具" -ForegroundColor Cyan
Write-Host "  ========================================" -ForegroundColor Cyan
Write-Host ""

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectDir

$OutputZip = Join-Path (Split-Path -Parent $ProjectDir) "TongueScan-iOS.zip"

# 需要排除的文件夹和文件
$ExcludePatterns = @(
    "node_modules",
    ".expo",
    "dist",
    "*.tsbuildinfo",
    ".git",
    "android",
    "pack-for-friend.ps1"
)

Write-Host "  项目路径: $ProjectDir" -ForegroundColor White
Write-Host "  输出文件: $OutputZip" -ForegroundColor White
Write-Host ""

# 删除旧的 zip
if (Test-Path $OutputZip) {
    Remove-Item $OutputZip -Force
    Write-Host "  已删除旧的 zip 文件" -ForegroundColor Yellow
}

# 创建临时目录
$TempDir = Join-Path $env:TEMP "TongueScan-pack-$(Get-Random)"
$TempProject = Join-Path $TempDir "TongueScan"

Write-Host "  正在复制文件..." -ForegroundColor White

# 复制项目到临时目录，排除不需要的文件
New-Item -ItemType Directory -Path $TempProject -Force | Out-Null

# 使用 robocopy 排除目录
$RobocopyExcludes = @("/XD", "node_modules", ".expo", "dist", ".git", "android")
robocopy $ProjectDir $TempProject /E /NFL /NDL /NJH /NJS /NC /NS /NP $RobocopyExcludes | Out-Null

# 删除 tsbuildinfo 文件
Get-ChildItem -Path $TempProject -Filter "*.tsbuildinfo" -Recurse | Remove-Item -Force 2>$null

# 删除 .env 文件（安全起见）
Get-ChildItem -Path $TempProject -Filter ".env" -Recurse | Remove-Item -Force 2>$null

# 删除 server/node_modules
$ServerNodeModules = Join-Path $TempProject "server\node_modules"
if (Test-Path $ServerNodeModules) {
    Remove-Item -Recurse -Force $ServerNodeModules
}

Write-Host "  正在压缩..." -ForegroundColor White

# 压缩
Compress-Archive -Path $TempProject -DestinationPath $OutputZip -CompressionLevel Optimal

# 清理临时目录
Remove-Item -Recurse -Force $TempDir

# 显示结果
$ZipSize = [math]::Round((Get-Item $OutputZip).Length / 1MB, 1)

Write-Host ""
Write-Host "  ========================================" -ForegroundColor Green
Write-Host "    打包完成！" -ForegroundColor Green
Write-Host "  ========================================" -ForegroundColor Green
Write-Host ""
Write-Host "  文件: $OutputZip" -ForegroundColor White
Write-Host "  大小: ${ZipSize} MB" -ForegroundColor White
Write-Host ""
Write-Host "  发送方法:" -ForegroundColor Yellow
Write-Host "    微信/QQ 直接发送这个 zip 文件" -ForegroundColor White
Write-Host "    或者用网盘分享（百度网盘、阿里云盘等）" -ForegroundColor White
Write-Host ""
Write-Host "  告诉你朋友:" -ForegroundColor Yellow
Write-Host "    1. 解压 zip 文件" -ForegroundColor White
Write-Host "    2. 打开终端，cd 到 TongueScan 文件夹" -ForegroundColor White
Write-Host "    3. 运行: bash setup-and-build.sh" -ForegroundColor White
Write-Host "    4. 按提示操作即可" -ForegroundColor White
Write-Host ""
Write-Host "  如果朋友不会用终端, 可以让他:" -ForegroundColor Yellow
Write-Host "    右键点击 setup-and-build.sh, 选择 [打开方式] - [终端]" -ForegroundColor White
Write-Host ""
