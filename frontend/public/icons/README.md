# Quanta Kanban Icons & Favicons

This folder contains all icons and favicons for the Quanta Kanban platform.

## Required Files

### Favicons
Place the following favicon files in this directory:

- `favicon.ico` - Standard favicon (16x16, 32x32, 48x48)
- `favicon-16x16.png` - 16x16 PNG favicon
- `favicon-32x32.png` - 32x32 PNG favicon
- `apple-touch-icon.png` - 180x180 PNG for iOS devices
- `android-chrome-192x192.png` - 192x192 PNG for Android
- `android-chrome-512x512.png` - 512x512 PNG for Android

### App Icons
- `logo.svg` - Main logo in SVG format
- `logo.png` - Main logo in PNG format (512x512 recommended)
- `logo-light.svg` - Light version for dark backgrounds
- `logo-dark.svg` - Dark version for light backgrounds

## Theme
The Quanta Kanban brand uses a **space/cosmic theme**:
- Primary icon: 🌌 (Milky Way emoji)
- Color scheme: Deep space blues, purples, with green/red accents
- Style: Modern, clean, with a futuristic feel

## Recommended Icon Design
- Use space-themed elements (stars, planets, galaxies)
- Incorporate kanban board elements (cards, columns)
- Keep it simple and recognizable at small sizes
- Use the brand colors from the application

## Usage in HTML
Update `frontend/index.html` to reference these icons:

```html
<link rel="icon" type="image/x-icon" href="/icons/favicon.ico">
<link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16x16.png">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32x32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/icons/site.webmanifest">
```

## Web App Manifest
Create a `site.webmanifest` file for PWA support:

```json
{
  "name": "Quanta Kanban",
  "short_name": "Quanta",
  "icons": [
    {
      "src": "/icons/android-chrome-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/android-chrome-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ],
  "theme_color": "#0a0e27",
  "background_color": "#0a0e27",
  "display": "standalone"
}
```

## Current Status
📁 Folder created and ready for icon files
🎨 Place your custom Quanta Kanban icons here
