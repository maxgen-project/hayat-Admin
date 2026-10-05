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

---

## 📱 Mobile Number Inputs in Project (मोबाइल नंबर इनपुट्स सूची)

प्रोजेक्ट में उपयोग किए गए सभी मोबाइल नंबर इनपुट और सर्च फ़ील्ड्स की संपूर्ण जानकारी [README_MOBILE_NUMBER_INPUTS.md](./README_MOBILE_NUMBER_INPUTS.md) में जोड़ी गई है।

### संक्षिप्त सूची:
1. **Add OPD** (`/add-opd`) - `name="mobile_no"` in `src/Opd/AddOpd.jsx`
2. **OPD Update Header** (`/opd-update/:id`) - `type="tel"` in `src/Opd/OpdInfo.jsx`
3. **OPD Search** (`/opd`) - Smart search input in `src/Opd/Opd.jsx`
4. **Add IPD** (`/add-ipd`) - `name="mobile"` in `src/Ipd/IpdAdd.jsx`
5. **IPD Update Header** (`/ipd-update/:id`) - `type="tel"` in `src/Ipd/IpdInfo.jsx`
6. **IPD Search** (`/ipd`) - Dropdown filter + search input in `src/Ipd/Ipd.jsx`
7. **Add / Edit Staff** (`/add-staff`, `/edit-staff/:staffId`) - `name="mobile_no"` in `src/Staff/AddUpdateStaffForm.jsx`
8. **Staff Search** (`/staff`) - Search input in `src/Staff/staff.jsx`
9. **Staff Transactions Search** (`/staff-transactions`) - Search input in `src/StaffTransaction/staffTransaction.jsx`
10. **Doctor Management** (`/doctor`) - Modal input `name="mobile_no"` in `src/Pages/Doctor.jsx`
11. **Lab Management** (`/lab`) - Modal input `name="mobile_no"` in `src/Pages/Lab.jsx`
12. **Lab Search** (`/lab`) - Search input in `src/Pages/Lab.jsx`
13. **Roles Management** (`/roles`) - Modal input `name="mobile_no"` in `src/Pages/Roles.jsx`
14. **Roles Search** (`/roles`) - Search input in `src/Pages/Roles.jsx`
15. **Scalp Management** (`/scalp`) - Modal input `name="mobile"` in `src/Pages/Scalp.jsx`
16. **Scalp Search** (`/scalp`) - Search input in `src/Pages/Scalp.jsx`
17. **Profile Settings** (`/settings`) - Profile edit input in `src/Pages/Setting.jsx`
18. **Fitness Certificate** (`/fitness-certificate`) - Modal input `name="mobile_no"` in `src/Pages/Fiteness_certificate.jsx`
19. **Fitness Certificate Search** (`/fitness-certificate`) - Search input in `src/Pages/Fiteness_certificate.jsx`
20. **Discharge Certificate Form** (`/discharge/new`, `/discharge/ipd/:ipdId`, `/discharge/edit/:dischargeId`) - Form input `name="mobile"` in `src/Pages/DischargeCertificate/DischargeForm.jsx`
21. **Login Page** (`/login`) - Identifier input (Email / Mobile) in `src/Pages/Login.jsx`

संपूर्ण विवरण के लिए देखें: [README_MOBILE_NUMBER_INPUTS.md](./README_MOBILE_NUMBER_INPUTS.md)