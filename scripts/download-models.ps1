# 模型下载脚本
# 用于在国内网络环境下预下载 AI 模型文件

$ErrorActionPreference = "Stop"

# 获取脚本所在目录的父目录（项目根目录）
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir

# 创建模型目录
$modelsDir = Join-Path $projectRoot "public\models"
if (!(Test-Path $modelsDir)) {
    New-Item -ItemType Directory -Path $modelsDir -Force
}

Write-Host "=== AI 模型下载工具 ===" -ForegroundColor Cyan
Write-Host "项目根目录: $projectRoot" -ForegroundColor Gray
Write-Host "模型目录: $modelsDir" -ForegroundColor Gray
Write-Host ""

# CDN 镜像源（按优先级排序）
$cdnMirrors = @(
    @{ Name = "jsDelivr Fastly"; Url = "https://fastly.jsdelivr.net/npm" },
    @{ Name = "unpkg"; Url = "https://unpkg.com" }
)

# 测试 CDN 可用性
function Test-CdnAvailability {
    param([string]$BaseUrl)
    try {
        $response = Invoke-WebRequest -Uri "$BaseUrl/@mediapipe/face_mesh/package.json" -Method Head -TimeoutSec 5 -UseBasicParsing
        return $response.StatusCode -eq 200
    } catch {
        return $false
    }
}

# 查找可用的 CDN
function Get-AvailableCdn {
    Write-Host "正在检测可用的 CDN 源..." -ForegroundColor Yellow
    foreach ($cdn in $cdnMirrors) {
        Write-Host "  测试 $($cdn.Name)..." -NoNewline
        if (Test-CdnAvailability -BaseUrl $cdn.Url) {
            Write-Host " [可用]" -ForegroundColor Green
            return $cdn
        } else {
            Write-Host " [不可用]" -ForegroundColor Red
        }
    }
    return $null
}

# 下载文件
function Download-File {
    param(
        [string]$Url,
        [string]$OutputPath
    )
    
    try {
        $dir = Split-Path $OutputPath -Parent
        if (!(Test-Path $dir)) {
            New-Item -ItemType Directory -Path $dir -Force | Out-Null
        }
        
        Write-Host "  下载: $Url" -ForegroundColor Gray
        Invoke-WebRequest -Uri $Url -OutFile $OutputPath -UseBasicParsing
        Write-Host "  保存: $OutputPath" -ForegroundColor Green
        return $true
    } catch {
        Write-Host "  失败: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# 主逻辑
$availableCdn = Get-AvailableCdn

if ($null -eq $availableCdn) {
    Write-Host ""
    Write-Host "错误：所有 CDN 源都不可用，请检查网络连接" -ForegroundColor Red
    Write-Host "您可以尝试使用 VPN 或代理" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "使用 CDN: $($availableCdn.Name) ($($availableCdn.Url))" -ForegroundColor Cyan
Write-Host ""

$baseUrl = $availableCdn.Url

# 定义要下载的模型
# 注意：COCO-SSD 模型由 TensorFlow.js 自动从 Google Cloud Storage 下载并缓存到 IndexedDB
# 首次加载可能较慢，之后会从缓存加载
$models = @(
    @{
        Name = "MediaPipe Face Mesh"
        Package = "@mediapipe/face_mesh"
        BaseUrl = $baseUrl
        Files = @(
            "face_mesh_solution_packed_assets.data",
            "face_mesh_solution_packed_assets_loader.js",
            "face_mesh_solution_simd_wasm_bin.js",
            "face_mesh_solution_simd_wasm_bin.wasm",
            "face_mesh.binarypb",
            "face_mesh_solution_wasm_bin.js",
            "face_mesh_solution_wasm_bin.wasm"
        )
        OutputDir = "$modelsDir/mediapipe-face-mesh"
    },
    @{
        Name = "MediaPipe Pose"
        Package = "@mediapipe/pose"
        BaseUrl = $baseUrl
        Files = @(
            "pose_solution_packed_assets.data",
            "pose_solution_packed_assets_loader.js",
            "pose_solution_simd_wasm_bin.js",
            "pose_solution_simd_wasm_bin.wasm",
            "pose_landmark_full.tflite",
            "pose_landmark_lite.tflite",
            "pose_landmark_heavy.tflite",
            "pose_solution_wasm_bin.js",
            "pose_solution_wasm_bin.wasm",
            "pose_web.binarypb"
        )
        OutputDir = "$modelsDir/mediapipe-pose"
    }
)

# 下载模型
$totalSuccess = 0
$totalFailed = 0

foreach ($model in $models) {
    Write-Host "正在下载 $($model.Name)..." -ForegroundColor Cyan
    
    # 使用模型的 BaseUrl
    $modelBaseUrl = $model.BaseUrl
    
    foreach ($file in $model.Files) {
        $url = "$modelBaseUrl/$($model.Package)/$file"
        $outputPath = "$($model.OutputDir)/$file"
        
        if (Download-File -Url $url -OutputPath $outputPath) {
            $totalSuccess++
        } else {
            $totalFailed++
        }
    }
    
    Write-Host ""
}

# 显示结果
Write-Host "=== 下载完成 ===" -ForegroundColor Cyan
Write-Host "成功: $totalSuccess 个文件" -ForegroundColor Green
if ($totalFailed -gt 0) {
    Write-Host "失败: $totalFailed 个文件" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== 模型说明 ===" -ForegroundColor Yellow
Write-Host "• MediaPipe 模型已下载到 public/models 目录" -ForegroundColor White
Write-Host "• COCO-SSD (YOLO) 模型由 TensorFlow.js 自动下载" -ForegroundColor White
Write-Host "  首次加载时会从 Google Cloud Storage 下载并缓存到浏览器" -ForegroundColor Gray
Write-Host "  如果下载慢，可以尝试使用 VPN 或等待自动重试" -ForegroundColor Gray
