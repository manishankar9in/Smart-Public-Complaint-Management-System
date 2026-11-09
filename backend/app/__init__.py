"""Compatibility package allowing `uvicorn app:app` or `uvicorn app.main:app`."""
import sys
from pathlib import Path

backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from main import app

__all__ = ["app"]

