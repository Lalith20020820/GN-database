# Grama Niladhari Data Management System (HTML5/Excel)

A static web-based dashboard tool designed for Grama Niladharis (Village Officers) to manage division-wide records, residents, wells, societies, achievements, and projects locally in the browser or via GitHub Pages.

## Core Features
- **Serverless Architecture**: Runs entirely in the browser (no Python/Flask installation required).
- **IndexedDB Storage**: Automatically auto-saves records locally in the browser cache.
- **Excel Import/Export**: Reads/writes Excel spreadsheet databases directly using client-side SheetJS.
- **Image Compression**: Downscales and compresses profile images directly to Base64 inside spreadsheet cells.
- **Consolidation Migrator**: Merges old separate Python spreadsheet outputs into a single Excel file.

## Quick Start
1. Double-click `Start_System.bat` in this folder to open the app in your default browser.
2. If this is a new setup, click **"Create New Database"** to populate sample data.
3. To load legacy files, navigate to **"Data Manager"** -> **"Merge Legacy Python Sheets"**. Choose your old `vasama_list.xlsx` and individual `*_data.xlsx` files to merge them.
4. Download your unified Excel database backups under **"Data Manager"** -> **"Export Data"**.

## Hosting on GitHub Pages
1. Push `index.html`, `style.css`, and `app.js` to a GitHub repository.
2. In the repository **Settings** -> **Pages**, set build source to **Deploy from branch**.
3. Select the `main` branch and `/ (root)` folder, then click **Save**.
4. The application will be live at `https://<your-username>.github.io/<repository-name>/`.
