# Hayat Plus Project - Bug Fix & Enhancement Checklist

## Pending Tasks

- [x] Hayat Plus project setup completed
- [x] Add back button on every page
- [x] Staff serial numbers are not matching (same as mobile app)
- [x] Lab total calculation issue:
- [x] Paid amount calculation issue
- [x] Balance calculation issue
- [x] Support payment in 2-3 steps
- [x] Lab services should be visible only after lab login (authority based)
- [x] Hospital services should be visible in hospital login only
- [x] Bed management should be available on one screen (currently taking 2-3 pages)
- [x] Box color issue (Green and Red)
- [x] Staff transaction:
- [x] Make transaction bold
- [x] Show one transaction per line
- [x] Latest transaction should appear on top
- [x] UHID and mobile number search not working
- [ ] Prescription Rx edit app dropdown issue
- [ ] OPD calculation:
  - Today's collection
  - Today's page calculation
- [x] OPD payment history is not opening
- [x] Print receipt should exactly match mobile app format
- [x] BP CURSER slash "/" issue
- [x] Chief complaints and vitals font size should be same on screen
- [x] RX list improvements
- [x] Chief complaints cursor should stay in first space after Enter
- [ ] Diagnosis should move on Enter key
- [ ] Visit pad sequence should match Update OPD sequence
- [x] Chief complaints vitals examination issue
- [x] BP cursor issue
- [ ] Right side menu column is not showing (OPD menu issue)
- [x] Chief complaints minimum duration not submitted:
- [x] No opinion should not appear
- [x] Empty field should remain blank
- [ ] Sequence issue in Rx diet advice notes next visit
- [ ] Remove unwanted "Ek Aur Notes" column
- [ ] RS BL CLEAR CVS CNS P formatting issue
- [ ] RX visit pad issue
- [x] Advice should work on single click 
- [ ] Visit pad print issue
- [ ] Timeline issue
- [ ] Discharge certificate RS CVS CNS PA issue
- [ ] Remove extra words after single line click
- [x] View discharge certificate issue

- [x] BP Auto-Slash on Tab  
- [x] In opd update Chief Complaints are not being added.
- [x] IPD -> Round -> staff transactin shopuld show only medical staff name
- [x] prescription print design same as mobile
- [x] opd view details print design same as mobile
- [x] opd -> wrong collection details
- [x] opd -> update -> added save and print button 
- [x] opd -> update -> advice should submit on enter
- [x] opd -> update -> chief complaint  - > removed extra inputs / complaint add problem
- [x] opd -> search with uhid and mobile number 
- [x] opd -> visit pad --> sequence same as update opd
- [x] opd -> visit pad -> add visit form should be in same page 

- [x] certificates -> print -> increased header gap in top
- [x] opd -> print details -> font size and font weight same as mobile 
- [x] opd ->Today's Collection -> remaining 











# Project Name

## 🌐 Live Demo
https://hayat-six.vercel.app

### Dashboard
- Integrated the dashboard using a single optimized API instead of multiple API calls.

### OPD Module
- Fixed continuous API calls caused by a rendering loop.
- Fixed filter functionality.
- Resolved pagination issues.

### IPD Module
- Fixed continuous API calls caused by a rendering loop.
- Fixed filter functionality.
- Resolved pagination issues.
- Fixed the issue where bill details were not being added correctly.

### Discharge Certificate
- Removed the Delete option as per the updated requirements.

### Beds Management
- Removed Add and Delete options according to the project requirements.

### Reports
- Updated Excel export to include payment details that were previously missing.
- Updated Excel export functionality.
- Added missing payment details in exported reports.
- Added ZIP file export functionality for PDF reports.
- Added Fitness Certificate report export in ZIP format.
- Added Discharge Certificate report export in ZIP format.
- Added ZIP file export functionality for Bill Details Excel reports.
---

## 🛠️ Summary

- ✅ Optimized API performance by eliminating unnecessary loop calls.
- ✅ Fixed multiple UI and functionality bugs.
- ✅ Improved filtering and pagination in OPD & IPD modules.
- ✅ Fixed billing-related functionality.
- ✅ Updated report exports with complete payment information.
- ✅ Applied permission-based UI changes for specific modules.

---
## Live Website

https://hayat-six.vercel.app