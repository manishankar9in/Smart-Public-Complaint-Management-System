from pathlib import Path
import asyncio
import sys
import os

backend_dir = Path(__file__).resolve().parent.parent
os.chdir(backend_dir)
sys.path.insert(0, str(backend_dir))

import dotenv

dotenv.load_dotenv()

from database.db import connect_to_mongo, db_manager
from database.db_init import ensure_bootstrap_admin


async def main() -> None:
    await connect_to_mongo()
    await ensure_bootstrap_admin()
    if db_manager.client:
        db_manager.client.close()
    print('Bootstrap admin password updated successfully')


if __name__ == '__main__':
    asyncio.run(main())
