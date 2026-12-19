#!/bin/bash
# Finder does not inherit the user's interactive shell configuration.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.foundry/bin"

fail() {
  printf '\n%s\n' "$1" >&2
  if [ -t 0 ]; then read -r -p "按回车键关闭窗口…" _; fi
  exit 1
}
has_node() {
  command -v npm >/dev/null && node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' >/dev/null 2>&1
}
if ! has_node && [ -r "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" >/dev/null 2>&1
fi
if ! has_node; then
  case "$(uname -m)" in
    arm64) arch=arm64; sha=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14 ;;
    x86_64) arch=x64; sha=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272 ;;
    *) fail "请先安装 Node.js 22 或更高版本。" ;;
  esac
  version=v24.24.0
  folder="node-$version-darwin-$arch"
  export PATH="$PWD/.runtime/$folder/bin:$PATH"
  if ! has_node; then
    echo "首次启动，正在下载便携版 Node.js 到项目目录…"
    mkdir -p .runtime || fail "请先解压项目并移到可写目录。"
    archive=".runtime/$folder.tar.gz"
    for attempt in 1 2 3; do
      curl --fail --location --connect-timeout 15 --output "$archive" "https://nodejs.org/dist/$version/$folder.tar.gz" && break
      [ "$attempt" != 3 ] || fail "下载失败，请检查网络，或自行安装 Node.js 22+ 后重试。"
    done
    printf '%s  %s\n' "$sha" "$archive" | shasum -a 256 -c - || fail "Node.js 文件校验失败，已停止。"
    tar -xzf "$archive" -C .runtime || fail "解压失败，请检查磁盘空间。"
    rm -f "$archive"
    hash -r
  fi
fi
has_node || fail "Node.js 或 npm 不可用，请安装 Node.js 22+。"
if [ "${DEMO_GROUP:-0}" = 1 ]; then exec node scripts/launch.mjs; fi
node scripts/launch.mjs
result=$?
[ "$result" = 0 ] || [ "$result" = 130 ] || fail "启动失败，请查看上方提示。"
