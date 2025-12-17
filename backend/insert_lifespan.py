#!/usr/bin/env python3
import shutil
from pathlib import Path

p = Path("server.py")
if not p.exists():
    print("server.py bulunamadı. Bu script'i projenin kökünde çalıştırın.")
    raise SystemExit(1)

# Backup
bak = p.with_suffix(".py.bak2")
shutil.copy(p, bak)
print(f"Yedek oluşturuldu: {bak}")

text = p.read_text()

# Ensure import exists
if "from contextlib import asynccontextmanager" not in text:
    # try to insert after motor import line
    text = text.replace(
        "from motor.motor_asyncio import AsyncIOMotorClient\n",
        "from motor.motor_asyncio import AsyncIOMotorClient\nfrom contextlib import asynccontextmanager\n",
        1,
    )
    print("`asynccontextmanager` import'u eklendi.")

# If lifespan exists already, quit
if "async def lifespan(" in text:
    print("Zaten `lifespan` fonksiyonu mevcut. Hiçbir şey yapılmadı.")
    raise SystemExit(0)

# Find location to insert (before app = FastAPI(lifespan=lifespan))
needle = "app = FastAPI(lifespan=lifespan)"
idx = text.find(needle)
if idx == -1:
    print("`app = FastAPI(lifespan=lifespan)` bulunamadı; manuel düzeltme gerekebilir.")
    raise SystemExit(1)

lifespan_fn = (
    "@asynccontextmanager\n"
    "async def lifespan(app: FastAPI):\n"
    "    \"\"\"Run startup and shutdown tasks.\"\"\"\n"
    "    try:\n"
    "        # Attempt to run DB seeding on startup (seed_database is defined later)\n"
    "        try:\n"
    "            await seed_database()\n"
    "        except Exception as e:\n"
    "            logging.getLogger(__name__).error(f\"Startup seed failed: {e}\")\n"
    "        yield\n"
    "    finally:\n"
    "        # Ensure DB client is closed on shutdown\n"
    "        client.close()\n\n"
)

new_text = text[:idx] + lifespan_fn + text[idx:]
p.write_text(new_text)
print("`lifespan` fonksiyonu eklendi. Orijinal dosya yedeklendi.")