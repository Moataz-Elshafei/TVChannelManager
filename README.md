# TV Channel Manager

A browser-based editor for LG TV GlobalClone channel list files (`.TLL`). Reorder, rename, categorize, and manage TV/radio channels without manual hex editing.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Then open `http://localhost:5173` and load a `.TLL` file exported from your LG TV.

## Usage Workflow

1. **Export from TV**: Settings → General → Channels → Channel Tuning → Transfer Channel List → Export to USB
2. **Load in editor**: Click "Load TLL File" and select `GlobalClone00001.TLL` from your USB drive
3. **Edit channels**:
   - Click channel numbers to reorder
   - Edit names inline
   - Assign categories from the dropdown
   - Use checkboxes for bulk delete/restore
   - Toggle 🔒 locked / ⏭️ skip / 👁️‍🗨️ hidden per channel
4. **Auto-sort (optional)**: Filter by network → Click "Auto-Sort by Category" to renumber by category priority
5. **Save**: Click "Save Changes" → Download modified `GlobalClone00001.TLL`
6. **Import to TV**: Copy file back to USB → Settings → Transfer Channel List → Import from USB

## Features

| Feature | Description |
|---------|-------------|
| **Parse TLL Format** | Reads LG GlobalClone XML with embedded JSON channel data |
| **Channel Operations** | Renumber, rename, move up/down, delete/restore |
| **Categorization** | Custom categories with drag-to-reorder priority |
| **Filtering** | By name, number, type (TV/Radio), network source |
| **Bulk Actions** | Multi-select + delete/restore |
| **Visibility Toggles** | Lock, skip, hide per channel |
| **Auto-Sort** | Renumber channels by category priority within a network |
| **Network Support** | DVB-T, DVB-C, DVB-S, Analog, IP |

## File Format

**Supported**: LG GlobalClone `.TLL` files (XML wrapper with JSON channel data)

**Structure parsed**:
- `ModelName`, `DTVInfo`, `country` — TV metadata
- `legacybroadcast` — JSON-encoded channel array
- Per-channel: number, name, source, PIDs, frequencies, flags (locked, skipped, hidden, deleted)

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| `Error parsing file: Failed to parse XML` | Corrupted or non-TLL file selected | Export a fresh channel list from your LG TV |
| `Please select a specific Network` | Auto-sort requires a filtered network | Select a network from the "All Networks" dropdown first |
| Changes not reflecting on TV | Wrong file imported or TV cached old list | Ensure exact filename `GlobalClone00001.TLL`; power cycle TV before import |
| Radio channels show wrong numbers | Major number flag collision | App handles `0x4000` radio flag automatically — re-save and re-import |

## Tech Stack

- **Framework**: React 19 + Vite 8
- **Parser**: Native DOMParser for XML, JSON.parse for channel data
- **Styling**: CSS Modules

## License

MIT
