#!/usr/bin/env python3
import re
import shutil
from pathlib import Path

p = Path("server.py")
if not p.exists():
    print("server.py not found in current directory.")
    raise SystemExit(1)

# Make backup
backup = p.with_suffix(".py.bak")
shutil.copy(p, backup)
print(f"Backup created at: {backup}")

text = p.read_text()

# 1) Add import if missing
if "from contextlib import asynccontextmanager" not in text:
    text = text.replace(
        "from motor.motor_asyncio import AsyncIOMotorClient\n",
        "from motor.motor_asyncio import AsyncIOMotorClient\nfrom contextlib import asynccontextmanager\n",
        1,
    )
    print("Added 'from contextlib import asynccontextmanager' import.")

# 2) Replace app creation with lifespan + app = FastAPI(lifespan=lifespan)
old_block = "# Create the main app\napp = FastAPI()\n"
if "app = FastAPI(lifespan=lifespan)" not in text and old_block in text:
    new_block = (
        "# Create the main app with lifespan handler (replaces deprecated on_event)\n"
        "@asynccontextmanager\n"
        "async def lifespan(app: FastAPI):\n"
        "    \"\"\"Run startup and shutdown tasks.\"\"\"\n"
        "    try:\n"
        "        # Run startup seed (seed_database is defined later)\n"
        "        try:\n"
        "            await seed_database()\n"
        "        except Exception as e:\n"
        "            logging.getLogger(__name__).error(f\"Startup seed failed: {e}\")\n"
        "        yield\n"
        "    finally:\n"
        "        # Ensure DB client is closed on shutdown\n"
        "        client.close()\n\n"
        "# Create the main app\n"
        "app = FastAPI(lifespan=lifespan)\n"
    )
    text = text.replace(old_block, new_block, 1)
    print("Replaced FastAPI app creation with lifespan handler.")

# 3) Remove shutdown decorated function block (if present)
text_new = re.sub(
    r'@app\.on_event\("shutdown"\)\s+async def shutdown_db_client\(\):\s+([ \t].*\n)+',
    '',
    text,
    flags=re.M,
)
if text_new != text:
    text = text_new
    print("Removed '@app.on_event(\"shutdown\")' function.")

# 4) Remove startup decorator line only (keep function)
text = text.replace('@app.on_event("startup")\nasync def seed_database():', 'async def seed_database():')

# Write changes
p.write_text(text)
print("Applied changes to server.py (backup: server.py.bak).")