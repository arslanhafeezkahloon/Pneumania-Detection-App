"""
Run this script ONCE to copy your hero background image into the right place.

Usage:
    1. Save the doctor+X-ray image anywhere on your computer
    2. Edit SOURCE_PATH below to point to it
    3. Run:  python save_hero_image.py
"""

import shutil, os

# ── EDIT THIS LINE — path to the image you downloaded ────────────────────────
SOURCE_PATH = r"C:\Users\YourName\Downloads\doctor_xray.jpg"   # <-- change this
# ─────────────────────────────────────────────────────────────────────────────

DEST_DIR  = os.path.join(os.path.dirname(__file__), 'static', 'images')
DEST_PATH = os.path.join(DEST_DIR, 'hero-bg.jpg')

os.makedirs(DEST_DIR, exist_ok=True)
shutil.copy2(SOURCE_PATH, DEST_PATH)
print(f"✅ Image saved to: {DEST_PATH}")
print("   Restart flask (python app.py) and refresh the browser.")
