#!/usr/bin/env python3
"""生成 Vercel 账号 2FA 的 TOTP 6 位码。

凭据不放在仓库里。密钥来源优先级：
  1. 环境变量 VERCEL_TOTP_SECRET
  2. ~/.secrets/vercel-2fa/README.txt 里的 TOTP_SECRET=... 行
  3. ~/.secrets/vercel-2fa/secret.txt（只放一行 base32 密钥）

用法：
  python3 scripts/vercel-totp.py          # 打印当前 6 位码与剩余秒数
  python3 scripts/vercel-totp.py --code   # 只打印 6 位码，便于管道使用

安全：不打印密钥本身；不要把它写进日志、提交或聊天记录。
"""
import base64
import hashlib
import hmac
import os
import struct
import sys
import time
from pathlib import Path

HOME = Path.home()
CANDIDATES = [
    HOME / ".secrets" / "vercel-2fa" / "README.txt",
    HOME / ".secrets" / "vercel-2fa" / "secret.txt",
]


def load_secret() -> str:
    env = os.environ.get("VERCEL_TOTP_SECRET", "").strip()
    if env:
        return env
    for path in CANDIDATES:
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if line.upper().startswith("TOTP_SECRET="):
                return line.split("=", 1)[1].strip()
            if path.name == "secret.txt" and line and not line.startswith("#"):
                return line
    raise SystemExit("找不到 TOTP 密钥：设置 VERCEL_TOTP_SECRET 或写入 ~/.secrets/vercel-2fa/")


def totp(secret: str, period: int = 30, digits: int = 6, at: float | None = None) -> str:
    key = base64.b32decode(secret.upper() + "=" * (-len(secret) % 8))
    counter = int((at if at is not None else time.time()) // period)
    digest = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(code % (10 ** digits)).zfill(digits)


def main() -> None:
    secret = load_secret()
    now = time.time()
    code = totp(secret, at=now)
    if "--code" in sys.argv:
        print(code)
        return
    left = int(30 - now % 30)
    print(f"{code}  (剩余 {left}s)")


if __name__ == "__main__":
    main()
