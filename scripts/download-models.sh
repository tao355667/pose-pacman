#!/bin/bash

# 模型下载脚本
# 用于在国内网络环境下预下载 AI 模型文件

set -e

# 创建模型目录
MODELS_DIR="public/models"
mkdir -p "$MODELS_DIR"

echo "=== AI 模型下载工具 ==="
echo ""

# CDN 镜像源（按优先级排序）
CDN_MIRRORS=(
    "https://fastly.jsdelivr.net/npm"
    "https://unpkg.com"
)

CDN_NAMES=(
    "jsDelivr Fastly"
    "unpkg"
)

# 测试 CDN 可用性
test_cdn() {
    local url="$1/@mediapipe/face_mesh/package.json"
    if curl -s --head --connect-timeout 5 "$url" | head -n 1 | grep -q "200"; then
        return 0
    fi
    return 1
}

# 查找可用的 CDN
find_available_cdn() {
    echo "正在检测可用的 CDN 源..."
    for i in "${!CDN_MIRRORS[@]}"; do
        echo -n "  测试 ${CDN_NAMES[$i]}..."
        if test_cdn "${CDN_MIRRORS[$i]}"; then
            echo " [可用]"
            AVAILABLE_CDN="${CDN_MIRRORS[$i]}"
            AVAILABLE_CDN_NAME="${CDN_NAMES[$i]}"
            return 0
        else
            echo " [不可用]"
        fi
    done
    return 1
}

# 下载文件
download_file() {
    local url="$1"
    local output="$2"
    local dir=$(dirname "$output")
    
    mkdir -p "$dir"
    
    echo "  下载: $url"
    if curl -sL "$url" -o "$output"; then
        echo "  保存: $output"
        return 0
    else
        echo "  失败!"
        return 1
    fi
}

# 主逻辑
if ! find_available_cdn; then
    echo ""
    echo "错误：所有 CDN 源都不可用，请检查网络连接"
    echo "您可以尝试使用 VPN 或代理"
    exit 1
fi

echo ""
echo "使用 CDN: $AVAILABLE_CDN_NAME ($AVAILABLE_CDN)"
echo ""

BASE_URL="$AVAILABLE_CDN"

# MediaPipe Face Mesh 文件
FACE_MESH_FILES=(
    "face_mesh_solution_packed_assets.data"
    "face_mesh_solution_packed_assets_loader.js"
    "face_mesh_solution_simd_wasm_bin.js"
    "face_mesh_solution_simd_wasm_bin.wasm"
    "face_mesh.binarypb"
)

# MediaPipe Pose 文件
POSE_FILES=(
    "pose_solution_packed_assets.data"
    "pose_solution_packed_assets_loader.js"
    "pose_solution_simd_wasm_bin.js"
    "pose_solution_simd_wasm_bin.wasm"
    "pose_landmark_full.tflite"
)

TOTAL_SUCCESS=0
TOTAL_FAILED=0

# 下载 Face Mesh
echo "正在下载 MediaPipe Face Mesh..."
for file in "${FACE_MESH_FILES[@]}"; do
    url="$BASE_URL/@mediapipe/face_mesh/$file"
    output="$MODELS_DIR/mediapipe-face-mesh/$file"
    if download_file "$url" "$output"; then
        ((TOTAL_SUCCESS++))
    else
        ((TOTAL_FAILED++))
    fi
done
echo ""

# 下载 Pose
echo "正在下载 MediaPipe Pose..."
for file in "${POSE_FILES[@]}"; do
    url="$BASE_URL/@mediapipe/pose/$file"
    output="$MODELS_DIR/mediapipe-pose/$file"
    if download_file "$url" "$output"; then
        ((TOTAL_SUCCESS++))
    else
        ((TOTAL_FAILED++))
    fi
done
echo ""

# 显示结果
echo "=== 下载完成 ==="
echo "成功: $TOTAL_SUCCESS 个文件"
if [ $TOTAL_FAILED -gt 0 ]; then
    echo "失败: $TOTAL_FAILED 个文件"
fi

echo ""
echo "提示：COCO-SSD 模型已包含在 public/models/coco-ssd 目录中"
