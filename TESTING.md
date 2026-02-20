# 🧪 Testing Guide - Demo Autofill Controller

Complete testing procedures to ensure everything works perfectly.

## ✅ Pre-Installation Checklist

Before loading the extension, verify:

- [ ] All files present (see PROJECT_SUMMARY.md)
- [ ] manifest.json has valid JSON syntax
- [ ] No accidental .txt or .backup files
- [ ] icons/icon.svg exists
- [ ] samples/example.json exists

## ✅ Installation Verification

After loading unpacked extension:

```javascript
// In Chrome DevTools popup, should work:
chrome.extension.getURL('popup.html')  // ✓ Returns path

// Icon should appear in toolbar
// Status badge shows "Idle"
```

### Test Checklist
- [ ] Extension appears in `chrome://extensions/`
- [ ] No red error indicator
- [ ] Extension icon visible in toolbar
- [ ] Can click icon → popup opens
- [ ] Popup shows "Idle" status
- [ ] All buttons visible (Start, Pause, Reset, etc.)

## ✅ File Upload Test

### Test 1: Load Example JSON
1. Click "📁 Choose JSON File"
2. Select `samples/example.json`
3. Check:
   - [ ] File info shows "✓ Loaded: example.json"
   - [ ] File info text turns green
   - [ ] Progress bar shows count (should be ~30 fields)
   - [ ] Section selector has options (personalInfo, address, etc.)
   - [ ] Start button is enabled

### Test 2: Invalid JSON
1. Create invalid.json with: `{invalid json}`
2. Try to upload
3. Check:
   - [ ] Error message appears
   - [ ] Popup doesn't break
   - [ ] Can try uploading another file

### Test 3: Valid But Empty JSON
1. Create empty.json with: `{}`
2. Upload
3. Check:
   - [ ] Loads successfully
   - [ ] Shows 0 fields
   - [ ] Start button disabled

## ✅ Speed Control Test

### Test Speed Switching
1. Load example.json
2. Test each speed button:
   - [ ] Click "Instant" → button highlights
   - [ ] Click "Medium" → button highlights
   - [ ] Click "Slow" → button highlights
3. Each click should deselect previous button

## ✅ Options Test

### Test Each Checkbox
1. Load example.json
2. For each option:
   - [ ] Can click to enable/disable
   - [ ] Checkmark toggles
   - [ ] No page reload needed

### Specific Tests
- [ ] `skipFilled`: Should prevent overwriting pre-filled fields
- [ ] `simulateTyping`: Should trigger typing animation on Medium/Slow
- [ ] `highlightFields`: Yellow highlight should appear while filling
- [ ] `autoScroll`: Page should scroll to current field

## ✅ Form Filling Test

### Setup Test Form
Visit: https://example.com (any site with forms)

OR use Google Form: https://forms.google.com

### Test Basic Filling
1. Open a web form
2. Load example.json into extension
3. Click "▶ Start"
4. Verify:
   - [ ] Status changes to "Running"
   - [ ] Progress bar animates
   - [ ] Fields begin filling
   - [ ] Progress counter increments
   - [ ] Pause button becomes enabled

### Test Different Field Types

**Test Text Input**:
- Should fill with value
- At Instant: should be immediate
- At Medium/Slow: should animate character-by-character

**Test Textarea**:
- Should fill with multi-line text
- Should handle special characters
- Should preserve formatting

**Test Select Dropdown**:
- Should select matching option
- Should handle exact match
- Should handle case-insensitive match

**Test Radio Buttons**:
- Should select correct option
- Should deselect others
- Should work with multiple groups

**Test Checkboxes**:
- Should check based on true value
- Should uncheck based on false value

**Test Number Inputs**:
- Should fill with number value
- Should handle decimals
- Should handle negative numbers

**Test Date Inputs**:
- Should fill with ISO format (YYYY-MM-DD)
- Should display correctly in browser format

## ✅ Control Buttons Test

### Test Start Button
- [ ] Click "Start" on loaded JSON
- [ ] Status changes to "Running"
- [ ] Fields begin filling
- [ ] Pause button enables
- [ ] Start button disables

### Test Pause Button
1. Start autofill
2. After 5-10 fields, click "⏸ Pause"
3. Verify:
   - [ ] Status changes to "Paused"
   - [ ] Filling stops mid-operation
   - [ ] Pause button disables
   - [ ] Resume button enables

### Test Resume Button
1. After pausing (see above)
2. Click "▶ Resume"
3. Verify:
   - [ ] Filling continues
   - [ ] Status returns to "Running"
   - [ ] Progress continues from where it stopped
   - [ ] Pause button enables again

### Test Reset Button
1. During or after autofill, click "↻ Reset"
2. Verify:
   - [ ] Status changes to "Idle"
   - [ ] Progress resets to 0
   - [ ] If start again, fills from beginning
   - [ ] Can re-run on same form

### Test Clear All Button
1. Load form with some filled data
2. Click "✕ Clear All"
3. Verify (requires confirmation):
   - [ ] Confirmation dialog appears
   - [ ] All filled fields become empty
   - [ ] Non-filled fields unchanged
   - [ ] Form is back to blank state

## ✅ Progress Tracking Test

### Test Progress Counter
1. Start autofill on form with multiple fields
2. Watch progress counter
3. Verify:
   - [ ] Counter shows "X / Y" format
   - [ ] X increments with each field
   - [ ] Y matches total fields found
   - [ ] Counter reaches Y when done

### Test Progress Bar
1. Watch progress bar during filling
2. Verify:
   - [ ] Bar width increases gradually
   - [ ] Bar reaches 100% when done
   - [ ] Smooth animation on width change

## ✅ Status Badge Test

### Test All Statuses
1. Initial state:
   - [ ] Badge shows "Idle"
   - [ ] Badge is gray

2. During filling:
   - [ ] Badge shows "Running"
   - [ ] Badge is green
   - [ ] Badge has pulse animation

3. After pause:
   - [ ] Badge shows "Paused"
   - [ ] Badge is orange

4. After completion:
   - [ ] Badge shows "Completed"
   - [ ] Badge is blue

## ✅ Edge Cases Test

### Test Empty Form Section
1. Load JSON: `{"empty": {}}`
2. Select "empty" section
3. Click Start
4. Verify:
   - [ ] Shows "No fields matched" error
   - [ ] Doesn't crash extension
   - [ ] Can try again with different JSON

### Test Pre-filled Fields
1. Fill some fields manually
2. Enable "Skip filled" checkbox
3. Load JSON and Start
4. Verify:
   - [ ] Pre-filled fields stay unchanged
   - [ ] Empty fields get filled
   - [ ] Only skipped fields are affected

### Test Rapid Clicking
1. Click Start, then immediately Pause
2. Click Resume, then Reset
3. Verify:
   - [ ] No errors or crashes
   - [ ] State management works correctly
   - [ ] UI stays responsive

### Test Hidden Fields
1. Add hidden field to page: `<input type="hidden" name="field1">`
2. Add it to JSON
3. Run autofill
4. Verify:
   - [ ] Hidden field is not filled
   - [ ] Only visible fields are processed

## ✅ Speed Test

### Test Instant Speed
1. Set Speed: "Instant"
2. Load form with 100+ fields
3. Start
4. Time it (should be ~1-2 seconds)
5. Verify:
   - [ ] All fields filled very quickly
   - [ ] No typing animation
   - [ ] No delays between fields

### Test Medium Speed
1. Set Speed: "Medium"
2. Load form with 10 fields
3. Start
4. Watch text be typed
5. Verify:
   - [ ] Text appears character-by-character
   - [ ] ~50ms delay per character
   - [ ] Realistic typing feel

### Test Slow Speed
1. Set Speed: "Slow"
2. Start on 5 fields
3. Watch typing
4. Verify:
   - [ ] Slower than Medium
   - [ ] ~150ms delay per character
   - [ ] Very visible character-by-character

## ✅ Multiple Sections Test

1. Load JSON with sections:
```json
{
  "personal": { "firstName": "John", "lastName": "Doe" },
  "address": { "street": "123 Main", "city": "NYC" }
}
```

2. Test "-- Entire Form --" option:
   - [ ] Fills both sections
   - [ ] All 4 fields filled

3. Test "personal" section:
   - [ ] Only 2 fields filled
   - [ ] Address fields remain empty

4. Test switching sections:
   - [ ] Can change selection between runs
   - [ ] Different data fills on each run

## ✅ React/Vue Compatibility Test

### Test React Form
Visit: https://github.com (has React forms)

1. Open React form
2. Load JSON matching field names
3. Run autofill
4. Verify:
   - [ ] Fields fill correctly
   - [ ] React state updates (check DevTools)
   - [ ] Form shows filled values
   - [ ] Form validation works if present

### Test Vue Form
1. Find Vue-based form (many available)
2. Load matching JSON
3. Run autofill
4. Verify:
   - [ ] v-model bindings update
   - [ ] Component re-renders
   - [ ] Data displays correctly

## ✅ Cross-browser Test

If possible, test on:
- [ ] Chrome (latest)
- [ ] Edge (if Chromium-based)
- [ ] Brave
- [ ] Other Chromium browsers

## ✅ Message Display Test

### Success Message
1. Load valid JSON
2. Check:
   - [ ] Green "✓ Successfully loaded" message appears
   - [ ] Message disappears after ~4 seconds

### Error Message
1. Try to upload invalid JSON
2. Or click Start with no data
3. Check:
   - [ ] Red error message appears
   - [ ] Error stays visible
   - [ ] Can dismiss or try again

### Info Message
1. Pause autofill
2. Check:
   - [ ] Info message "Autofill paused"
   - [ ] Blue/teal colored background
   - [ ] Disappears after few seconds

## ✅ Console Check

In DevTools Console, should see:
```
✓ "Demo Autofill Controller - Content script loaded"
✓ No red errors
✓ No warnings about permissions
✓ All field detection working
```

## ✅ Performance Test

### Memory Test
1. Load extension
2. Open DevTools → Memory
3. Run autofill on large form (500+ fields)
4. Check:
   - [ ] Memory stays under 20MB
   - [ ] No memory leaks after completion
   - [ ] Extension garbage collects after done

### Speed Test
1. Time different scenarios:
   - [ ] Load JSON: < 100ms
   - [ ] Fill 100 fields instant: < 2 seconds
   - [ ] Fill 100 fields medium: < 15 seconds
   - [ ] Pause/Resume: instant

## ✅ Final Validation Checklist

- [ ] Extension loads without errors
- [ ] Can upload JSON files
- [ ] Can fill text inputs
- [ ] Can fill textareas
- [ ] Can select dropdowns
- [ ] Can select radio buttons
- [ ] Can check checkboxes
- [ ] Can fill date inputs
- [ ] Can fill number inputs
- [ ] Can pause/resume
- [ ] Can reset
- [ ] Can clear fields
- [ ] Progress tracking works
- [ ] Speed selection works
- [ ] Options checkboxes work
- [ ] Status badge updates
- [ ] Section selection works
- [ ] No console errors
- [ ] No memory leaks
- [ ] Performance is good
- [ ] React/Vue forms work

## 📊 Test Results Template

```
Extension: Demo Autofill Controller
Date: ___________
Tester: ___________

Installation: ✓ / ✗
File Upload: ✓ / ✗
Form Filling: ✓ / ✗
Field Types: ✓ / ✗
Controls: ✓ / ✗
Speed: ✓ / ✗
Performance: ✓ / ✗
React/Vue: ✓ / ✗

Issues Found:
- 
- 
- 

Overall Status: ✓ PASS / ✗ FAIL
```

---

**All tests passing?** 🎉 Extension is ready to use!

**Found issues?** Check TROUBLESHOOTING in README.md or INSTALL.md
