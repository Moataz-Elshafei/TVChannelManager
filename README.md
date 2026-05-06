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
2. **Load in editor**: Click "Load TLL" and select `GlobalClone00001.TLL` from your USB drive
3. **Edit channels**:
   - Drag channels by number or use ↑/↓ arrows to reorder
   - Edit names inline
   - Assign categories from the dropdown
   - Use checkboxes for bulk delete/restore
   - Toggle 🔒 locked / ⏭️ skip / 👁️‍🗨️ hidden per channel
4. **Save Project (optional)**: Click "Save Project" to export JSON checkpoint with all edits and categories
5. **Resume later**: Click "Load Project" to restore previous work
6. **Auto-sort (optional)**: Filter by network → Click "Auto-Sort by Category" to renumber by category priority
7. **Export TLL**: Click "Export TLL" → Download modified `GlobalClone00001.TLL`
8. **Import to TV**: Copy file back to USB → Settings → Transfer Channel List → Import from USB

## Features

| Feature | Description |
|---------|-------------|
| **Parse TLL Format** | Reads LG GlobalClone XML with embedded JSON channel data |
| **Channel Operations** | Drag-to-reorder, rename, move up/down, delete/restore |
| **Categorization** | Custom categories with drag-to-reorder priority |
| **Filtering** | By name, number, type (TV/Radio), network source, deleted status |
| **Stats Bar** | Live count of total/filtered/selected by type and network |
| **Bulk Actions** | Multi-select visible channels only + delete/restore |
| **Visibility Toggles** | Lock, skip, hide per channel |
| **Project Save/Load** | Export/import JSON checkpoints with all edits and categories |
| **Auto-Sort** | Renumber channels by category priority within a network |
| **Smart Reordering** | Filtered views get consecutive numbering (1,2,3...) |
| **Network Support** | DVB-T, DVB-C, DVB-S, Analog, IP |
| **Radio Flag Handling** | Preserves `0x4000` flag in majorNumber for radio channels |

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
| Gaps in filtered channel numbers | Reordering affected hidden channels | Filtered views now renumber consecutively; hidden channels placed after |

## Tech Stack

- **Framework**: React 19 + Vite 8
- **Parser**: Native DOMParser for XML, JSON.parse for channel data
- **Styling**: CSS Modules

## License

MIT
