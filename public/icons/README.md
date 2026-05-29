Place downloaded icon source files here.

Recommended structure for this project:

1. Keep the original downloaded files in `public/icons/`
2. Use Next.js app-router icon files in `app/` for the active browser icon

Preferred filenames:

- `app/favicon.ico`
  Use this if you have an `.ico` file and want the standard browser tab icon.

- `app/icon.png`
  Use this if you have a `.png` file and want Next.js to auto-detect it as the app icon.

- `app/apple-icon.png`
  Optional. Use this for Apple devices / saved home screen icons.

Suggested naming inside this folder:

- `public/icons/etsy-original.png`
- `public/icons/etsy-512.png`
- `public/icons/etsy-square.svg`

Quick rule:

- Store source files in `public/icons/`
- Put the active icon in `app/` with one of the reserved names above
