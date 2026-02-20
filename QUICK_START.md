# ⚡ Quick Reference - Demo Autofill Controller

## 🚀 30-Second Setup

```
1. Go to chrome://extensions/
2. Enable "Developer mode" (top-right)
3. Click "Load unpacked"
4. Select this folder
5. Done! ✅
```

## 📋 Folder Structure Required

```
✓ manifest.json          (required)
✓ popup.html             (required)
✓ popup.js               (required)
✓ content.js             (required)
✓ service-worker.js      (required)
✓ icons/icon.svg         (required)
✓ samples/example.json   (optional - for testing)
✓ README.md              (optional - documentation)
```

## 🎯 Basic Usage

```
1. Click extension icon
2. Upload → Select JSON file
3. Configure options
4. Click "▶ Start"
5. Watch fields fill automatically
```

## ⚙️ Configuration Options

| Option | Meaning | Default |
|--------|---------|---------|
| Instant | Fill all at once | ✓ |
| Medium | 50ms typing delay | - |
| Slow | 150ms typing delay | - |
| Simulate typing | Character-by-character | ✓ |
| Skip filled | Don't overwrite | ✓ |
| Highlight field | Yellow highlight | ✓ |
| Auto-scroll | Jump to field | ✓ |

## 🎮 Control Buttons

| Button | Action | Shortcut |
|--------|--------|----------|
| Start | Begin autofill | - |
| Pause | Pause autofill | - |
| Resume | Continue after pause | - |
| Reset | Start from beginning | - |
| Clear All | Empty all fields | - |

## 🆘 Quick Troubleshooting

### Extension won't load
- Check all files exist (see structure above)
- Check manifest.json for syntax errors
- Reload extension in `chrome://extensions/`

### Fields not filling
- Check JSON key names match field attributes
- Verify fields are visible (not hidden)
- Use sample JSON to test first

### "No fields found"
- Open DevTools (F12)
- Check if page has form fields: 
  ```javascript
  document.querySelectorAll('input, select, textarea').length
  ```

### JSON won't load
- Validate JSON syntax at [jsonlint.com](https://jsonlint.com)
- Ensure file is .json
- Check for special characters

## 📝 Example JSON

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "address": {
    "street": "123 Main St",
    "city": "New York"
  }
}
```

## 🔗 Important Links

| Link | Purpose |
|------|---------|
| `chrome://extensions/` | Manage extensions |
| [JSON Validator](https://jsonlint.com) | Check JSON syntax |
| [Chrome Debugging](edge://inspect) | Debug extension |
| F12 | Developer tools |

## 📊 Performance

| Task | Speed |
|------|-------|
| 100 fields instant | 1-2 sec |
| 100 fields medium | 5-10 sec |
| 100 fields slow | 15-20 sec |

## ✅ Checklist

- [ ] All required files in folder
- [ ] manifest.json has valid JSON
- [ ] Extension loaded in `chrome://extensions/`
- [ ] No red error indicator
- [ ] Can click extension icon
- [ ] Popup opens successfully
- [ ] Can upload JSON file
- [ ] Can click Start button

## 🔒 Safety Reminder

✓ No data is uploaded anywhere  
✓ Everything runs locally  
✓ Never auto-submits forms  
✓ Only fills visible fields  
✓ [View source anytime](chrome://extensions/) → Click "Details"

## 📞 Need Help?

1. Read [README.md](README.md) for details
2. Check [INSTALL.md](INSTALL.md) for troubleshooting
3. View [DEVELOPER.md](DEVELOPER.md) to customize
4. Inspect extension (Right-click → Inspect)
5. Check console (F12) for errors

---

**Version**: 1.0.0 | **Manifest**: V3 | **Created**: 2026
