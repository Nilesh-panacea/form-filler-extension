# Array Mode Usage Guide

## What is Array Mode?

Array Mode allows you to fill form fields sequentially using an ordered list of values. Values are applied to form fields in **DOM order** (the order they appear in the HTML).

## JSON Format

Create a JSON file containing a simple array of values:

```json
[
  "John",
  "Doe",
  "john.doe@example.com",
  "India",
  "Medium",
  "+91-9876543210",
  "Software Engineer",
  "Tech Solutions Pvt Ltd",
  "Male",
  "1995-08-15",
  "123 Main Street",
  "Mumbai",
  "Maharashtra",
  "[PASS]",
  "400001",
  "India",
  "English",
  "john_doe_95",
  "Active",
  "Premium",
  "2026-02-20"
]
```

## How to Use

### Step 1: Open the Extension
- Click the **Demo Autofill Controller** extension icon in Chrome.

### Step 2: Load the JSON File
- Click **"Choose File"** or the upload button.
- Select your array JSON file.
- You should see a success message like: `✓ Successfully loaded array with 21 entries`

### Step 3: Configure Options (Optional)
- **Simulate Typing**: Check to type values character-by-character (slower, more human-like).
- **Speed**: Choose `Instant`, `Medium`, or `Slow`.
- **Highlight Fields**: Auto-highlights each field being filled.
- **Auto Scroll**: Scrolls to each field automatically.

### Step 4: Click "Start"
- The extension finds all form fields on the page.
- Values from your array are applied in order, **one per visible field**.
- A progress bar shows current/total fields filled.

## Special Values

| Value | Behavior |
|-------|----------|
| `"[PASS]"` | Skip this field (do not fill) |
| `null` | Skip this field |
| `undefined` | Skip this field |

## Field Correspondence Example

If your form has these visible fields (in DOM order):
```
1. First Name (input)
2. Last Name (input)
3. Email (input)
4. Country (select)
5. Size (MUI dropdown)
6. Phone (input)
... etc
```

Your array values will map like:
```
Array[0] = "John"           → First Name
Array[1] = "Doe"            → Last Name
Array[2] = "john.doe@..."   → Email
Array[3] = "India"          → Country
Array[4] = "Medium"         → Size
Array[5] = "+91-9876..."    → Phone
Array[13] = "[PASS]"        → Skip this field
... and so on
```

## Tips

- **Count your fields**: Open DevTools (F12), paste in Console:
  ```javascript
  console.log(document.querySelectorAll('input, select, textarea').length);
  ```
  Make sure your array has at least that many entries (or use `[PASS]` for fields you don't need).

- **Test on a test form first**: Try with a smaller JSON array to ensure field order is correct.

- **Use `[PASS]` for optional fields**: If a field should stay empty, use `"[PASS]"` in that array position.

- **Reload after filling**: Click **Reset** to clear and start over.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "No form fields found" | The page has no input/select/textarea elements. Try reloading the page. |
| Values fill wrong fields | Your array order doesn't match the page's field order. Inspect the form and adjust your JSON order. |
| Dropdown not filling | Dropdowns must be visible `<select>` elements or MUI-style fields with `ul[role='listbox']`. |
| Some fields skipped | If a form field is hidden (display:none), it's automatically skipped. |

## Quick Start Example

**Form with 3 fields:**
```
Name:  ___________
Email: ___________
Age:   ___________
```

**JSON:**
```json
["Alice", "alice@example.com", "28"]
```

**Result:**
- Name ← "Alice"
- Email ← "alice@example.com"
- Age ← "28"

Done!
