# Project Mobile Number Inputs Reference Guide
# (प्रोजेक्ट में उपयोग किए गए सभी मोबाइल नंबर इनपुट्स की संपूर्ण सूची)

इस दस्तावेज़ में Hayat Plus प्रोजेक्ट के अंदर उपयोग किए गए प्रत्येक **Mobile Number Input Field**, **Search Input (Mobile Search)** और **Display / Export Locations** की विस्तृत जानकारी दी गई है।

---

## 📑 त्वरित सारांश (Quick Summary Table)

| # | Page / Feature Name | Route / Page Link | File & Line Range | Input Type & Name / State | Purpose / Context |
|---|---------------------|-------------------|-------------------|---------------------------|-------------------|
| 1 | **Add OPD** | `/add-opd` | [AddOpd.jsx:428-440](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/AddOpd.jsx#L428-L440) | `<input name="mobile_no" ...>` (`form.mobile_no`) | नए OPD मरीज़ के रजिस्ट्रेशन के समय मोबाइल नंबर इनपुट (Required, 10 Digits) |
| 2 | **OPD Update (Patient Info Header)** | `/opd-update/:id` | [OpdInfo.jsx:504-513](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/OpdInfo.jsx#L504-L513) | `<input type="tel" ...>` (`editForm.mobile_no`) | OPD मरीज़ का विवरण एडिट/अपडेट करते समय मोबाइल नंबर इनपुट |
| 3 | **OPD List (Smart Search)** | `/opd` | [Opd.jsx:671-677](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/Opd.jsx#L671-L677) | `<input type="text" ...>` (`search`) | Patient Name, UHID या Mobile Number से OPD लिस्ट सर्च करने का इनपुट |
| 4 | **Add IPD** | `/add-ipd` | [IpdAdd.jsx:253-266](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdAdd.jsx#L253-L266) | `<input name="mobile" ...>` (`form.mobile`) | नए IPD मरीज़ के एडमिशन के समय मोबाइल नंबर इनपुट (Required, 10 Digits) |
| 5 | **IPD Update (Patient Info Header)** | `/ipd-update/:id` | [IpdInfo.jsx:607-612](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdInfo.jsx#L607-L612) | `<input type="tel" ...>` (`editForm.mobile`) | एडमिटेड IPD मरीज़ का संपर्क नंबर इनलाइन एडिट करने का इनपुट |
| 6 | **IPD List (Search Filter)** | `/ipd` | [Ipd.jsx:373-390](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/Ipd.jsx#L373-L390) | `<select>` + `<input type="text" ...>` (`search`) | ड्रॉपडाउन में "Mobile Number" चुनकर IPD रिकॉर्ड्स सर्च करने का इनपुट |
| 7 | **Add / Edit Staff** | `/add-staff`, `/edit-staff/:staffId` | [AddUpdateStaffForm.jsx:383-390](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Staff/AddUpdateStaffForm.jsx#L383-L390) | `<input type="tel" name="mobile_no" ...>` (`formData.mobile_no`) | स्टाफ मेंबर को जोड़ते या एडिट करते समय मोबाइल नंबर इनपुट (Required, 10 Digits) |
| 8 | **Staff List Search** | `/staff` | [staff.jsx:176-182](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Staff/staff.jsx#L176-L182) | `<input type="text" ...>` (`search`) | Staff Name, Department या Mobile Number द्वारा स्टाफ सर्च करने का इनपुट |
| 9 | **Staff Transactions Search** | `/staff-transactions` | [staffTransaction.jsx:88-94](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/StaffTransaction/staffTransaction.jsx#L88-L94) | `<input type="text" ...>` (`search`) | स्टाफ के मोबाइल नंबर या नाम से ट्रांजेक्शन सर्च करने का इनपुट |
| 10 | **Doctor Management (Add/Edit)** | `/doctor` | [Doctor.jsx:734-748](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Doctor.jsx#L734-L748) | `<input type="tel" name="mobile_no" ...>` (`formData.mobile_no`) | डॉक्टर जोड़ने या एडिट करने के मोडल में 10-अंकों का मोबाइल नंबर इनपुट |
| 11 | **Lab Management (Add/Edit Entry)** | `/lab` | [Lab.jsx:669-679](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Lab.jsx#L669-L679) | `<input type="tel" name="mobile_no" ...>` (`formData.mobile_no`) | लैब टेस्ट/मरीज़ एंट्री मोडल में मोबाइल नंबर इनपुट |
| 12 | **Lab List Search** | `/lab` | [Lab.jsx:921-927](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Lab.jsx#L921-L927) | `<input type="text" ...>` (`search`) | SR No, Name या Mobile Number द्वारा लैब रिकॉर्ड्स सर्च करने का इनपुट |
| 13 | **Roles & Permissions (Add/Edit User)** | `/roles` | [Roles.jsx:424-434](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Roles.jsx#L424-L434) | `<input type="tel" name="mobile_no" ...>` (`formData.mobile_no`) | यूज़र/रोल बनाते या एडिट करते समय मोबाइल नंबर इनपुट (Required) |
| 14 | **Roles Search** | `/roles` | [Roles.jsx:235-241](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Roles.jsx#L235-L241) | `<input type="text" ...>` (`search`) | Name, Email, Phone या Address द्वारा यूज़र सर्च करने का इनपुट |
| 15 | **Scalp Management (Add Entry)** | `/scalp` | [Scalp.jsx:461-470](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Scalp.jsx#L461-L470) | `<input type="tel" name="mobile" ...>` (`formData.mobile`) | स्कैल्प रिकॉर्ड जोड़ते समय मरीज़ का मोबाइल नंबर इनपुट (Required, 10 Digits) |
| 16 | **Scalp Search** | `/scalp` | [Scalp.jsx:672-678](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Scalp.jsx#L672-L678) | `<input type="text" ...>` (`search`) | Name, Mobile या Bed द्वारा स्कैल्प रिकॉर्ड्स सर्च करने का इनपुट |
| 17 | **Settings / Profile** | `/settings` | [Setting.jsx:466-475](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Setting.jsx#L466-L475) | `<input type="tel" name="mobile_no" ...>` (`formData.mobile_no`) | प्रोफाइल एडिट स्क्रीन में एडमिन/यूज़र का मोबाइल नंबर फ़ील्ड (Disabled) |
| 18 | **Fitness Certificate (Add)** | `/fitness-certificate` | [Fiteness_certificate.jsx:631-640](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Fiteness_certificate.jsx#L631-L640) | `<input type="tel" name="mobile_no" ...>` (`formData.mobile_no`) | फिटनेस सर्टिफिकेट फॉर्म में मरीज़ का मोबाइल नंबर इनपुट (Required, 10 Digits) |
| 19 | **Fitness Certificate Search** | `/fitness-certificate` | [Fiteness_certificate.jsx:970-976](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Fiteness_certificate.jsx#L970-L976) | `<input type="text" ...>` (`search`) | Name, Mobile या Referrer द्वारा फिटनेस सर्टिफिकेट सर्च करने का इनपुट |
| 20 | **Discharge Certificate Form** | `/discharge/new`, `/discharge/ipd/:ipdId`, `/discharge/edit/:dischargeId` | [DischargeForm.jsx:359-361](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/DischargeCertificate/DischargeForm.jsx#L359-L361) | `<input type="tel" name="mobile" ...>` (`formData.mobile`) | डिस्चार्ज सर्टिफिकेट बनाते/एडिट करते समय मोबाइल नंबर इनपुट (Required, 10 Digits) |
| 21 | **Admin Login Page** | `/login` | [Login.jsx:176-186](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Login.jsx#L176-L186) | `<input type="text" ...>` (`identifier`) | ईमेल अथवा मोबाइल नंबर द्वारा लॉगिन करने का इनपुट (Label: "Email / Mobile") |

---

## 🔍 विस्तृत विवरण (Detailed Breakdown)

### 1. OPD Module

#### 1.1 Add OPD (`/add-opd`)
- **पेज नाम**: Add OPD Patient Registration
- **पेज लिंक**: `/add-opd`
- **फ़ाइल लिंक**: [src/Opd/AddOpd.jsx#L428-L440](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/AddOpd.jsx#L428-L440)
- **फ़ील्ड विवरण**:
  - Label: `Mobile *`
  - Name: `mobile_no`
  - State: `form.mobile_no`
  - Input Type: `<input name="mobile_no" inputMode="tel" autoComplete="tel" placeholder="Mobile *" ... />`
  - Validation: 10-digit validation (`validatePhone`), Required field.

#### 1.2 OPD Update Header (`/opd-update/:id`)
- **पेज नाम**: OPD Update (Sticky Header Patient Information)
- **पेज लिंक**: `/opd-update/:id`
- **फ़ाइल लिंक**: [src/Opd/OpdInfo.jsx#L504-L513](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/OpdInfo.jsx#L504-L513) (Included in [src/Opd/OpdUpdate.jsx#L57](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/OpdUpdate.jsx#L57))
- **फ़ील्ड विवरण**:
  - Label: `Mobile Number`
  - State: `editForm.mobile_no`
  - Input Type: `<input type="tel" placeholder="Mobile number" ... />`
  - Function: OPD मरीज़ की जानकारी को इनलाइन एडिट करने के लिए उपयोग किया जाता है।

#### 1.3 OPD Search Bar (`/opd`)
- **पेज नाम**: OPD Management / List
- **पेज लिंक**: `/opd`
- **फ़ाइल लिंक**: [src/Opd/Opd.jsx#L671-L677](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/Opd.jsx#L671-L677)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search by Patient Name, UHID, or Mobile Number...`
  - State: `search`
  - Input Type: `<input type="text" ... />`
  - Function: अंक दर्ज करने पर सीधे API पैरामीटर `mobile_number` के ज़रिए सर्च ट्रिगर करता है।

---

### 2. IPD Module

#### 2.1 Add IPD (`/add-ipd`)
- **पेज नाम**: Add IPD Patient Admission
- **पेज लिंक**: `/add-ipd`
- **फ़ाइल लिंक**: [src/Ipd/IpdAdd.jsx#L253-L266](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdAdd.jsx#L253-L266)
- **फ़ील्ड विवरण**:
  - Label: `Mobile *`
  - Name: `mobile`
  - State: `form.mobile`
  - Input Type: `<input name="mobile" inputMode="tel" autoComplete="tel" placeholder="Mobile *" ... />`
  - Validation: Required, 10-digit validation (`validatePhone`).

#### 2.2 IPD Update Header (`/ipd-update/:id`)
- **पेज नाम**: IPD Update (Patient Information Card)
- **पेज लिंक**: `/ipd-update/:id`
- **फ़ाइल लिंक**: [src/Ipd/IpdInfo.jsx#L607-L612](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdInfo.jsx#L607-L612) (Included in [src/Ipd/IpdUpdate.jsx#L34](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdUpdate.jsx#L34))
- **फ़ील्ड विवरण**:
  - Label: `Mobile Number`
  - State: `editForm.mobile`
  - Input Type: `<input type="tel" ... />`
  - Function: एडमिटेड IPD मरीज़ का मोबाइल नंबर इनलाइन अपडेट करने के लिए।

#### 2.3 IPD Search Bar (`/ipd`)
- **पेज नाम**: IPD Management / List
- **पेज लिंक**: `/ipd`
- **फ़ाइल लिंक**: [src/Ipd/Ipd.jsx#L373-L390](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/Ipd.jsx#L373-L390)
- **फ़ील्ड विवरण**:
  - Filter Select: `<option value="mobile_number">Mobile Number</option>`
  - Placeholder: `Search by mobile number...`
  - State: `search`, `searchType`
  - Input Type: `<input type="text" ... />`
  - Function: IPD में मोबाइल नंबर चुनकर फिल्टर करने के लिए।

---

### 3. Staff Module

#### 3.1 Add / Edit Staff Form (`/add-staff`, `/edit-staff/:staffId`)
- **पेज नाम**: Add Staff / Edit Staff Form
- **पेज लिंक**: `/add-staff` एवं `/edit-staff/:staffId`
- **फ़ाइल लिंक**: [src/Staff/AddUpdateStaffForm.jsx#L383-L390](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Staff/AddUpdateStaffForm.jsx#L383-L390)
- **फ़ील्ड विवरण**:
  - Label: `Mobile Number *`
  - Name: `mobile_no`
  - State: `formData.mobile_no`
  - Input Type: `<input type="tel" name="mobile_no" placeholder="Mobile Number" ... />`
  - Validation: Required, 10-digit Regex (`/^\d{10}$/`).

#### 3.2 Staff List Search (`/staff`)
- **पेज नाम**: Staff Management
- **पेज लिंक**: `/staff`
- **फ़ाइल लिंक**: [src/Staff/staff.jsx#L176-L182](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Staff/staff.jsx#L176-L182)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search Staff, Department, Mobile...`
  - State: `search`
  - Filter Logic: `staffItem?.mobile_no?.toString().includes(searchText)`

#### 3.3 Staff Transactions Search (`/staff-transactions`)
- **पेज नाम**: Staff Transactions
- **पेज लिंक**: `/staff-transactions`
- **फ़ाइल लिंक**: [src/StaffTransaction/staffTransaction.jsx#L88-L94](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/StaffTransaction/staffTransaction.jsx#L88-L94)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search staff, department, category, note...`
  - State: `search`
  - Filter Logic: `txn.staff_data?.mobile_no?.toString().includes(searchText)`

---

### 4. Doctor Module

#### 4.1 Doctor Add / Edit Modal (`/doctor`)
- **पेज नाम**: Doctor Management
- **पेज लिंक**: `/doctor`
- **फ़ाइल लिंक**: [src/Pages/Doctor.jsx#L734-L748](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Doctor.jsx#L734-L748)
- **फ़ील्ड विवरण**:
  - Placeholder: `Mobile Number *`
  - Name: `mobile_no`
  - State: `formData.mobile_no`
  - Input Type: `<input type="tel" inputMode="tel" autoComplete="tel" placeholder="Mobile Number *" ... />`
  - Validation: Required, exactly 10 digits (`validatePhone`).

---

### 5. Lab Module

#### 5.1 Lab Entry Add / Edit Modal (`/lab`)
- **पेज नाम**: Lab Management
- **पेज लिंक**: `/lab`
- **फ़ाइल लिंक**: [src/Pages/Lab.jsx#L669-L679](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Lab.jsx#L669-L679)
- **फ़ील्ड विवरण**:
  - Label: `Mobile Number`
  - Name: `mobile_no`
  - State: `formData.mobile_no`
  - Input Type: `<input type="tel" placeholder="Enter mobile number" ... />`
  - Validation: `validatePhone` onBlur.

#### 5.2 Lab Search Bar (`/lab`)
- **पेज नाम**: Lab Management
- **पेज लिंक**: `/lab`
- **फ़ाइल लिंक**: [src/Pages/Lab.jsx#L921-L927](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Lab.jsx#L921-L927)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search by SR No, name, mobile...`
  - State: `search`
  - Filter Logic: `lab?.mobile_no?.toString().includes(searchText)`

---

### 6. Roles & Permissions Module

#### 6.1 Role User Add / Edit Modal (`/roles`)
- **पेज नाम**: Roles & User Management
- **पेज लिंक**: `/roles`
- **फ़ाइल लिंक**: [src/Pages/Roles.jsx#L424-L434](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Roles.jsx#L424-L434)
- **फ़ील्ड विवरण**:
  - Label: `Mobile Number *`
  - Name: `mobile_no`
  - State: `formData.mobile_no`
  - Input Type: `<input type="tel" pattern="[0-9]*" placeholder="e.g. 9898989898" ... />`
  - Validation: Required, digits pattern.

#### 6.2 Roles Search Bar (`/roles`)
- **पेज नाम**: Roles & User Management
- **पेज लिंक**: `/roles`
- **फ़ाइल लिंक**: [src/Pages/Roles.jsx#L235-L241](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Roles.jsx#L235-L241)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search name, email, phone, address...`
  - State: `search`
  - Filter Logic: `roleItem?.mobile_no?.toString().includes(searchText)`

---

### 7. Scalp Module

#### 7.1 Scalp Add Modal (`/scalp`)
- **पेज नाम**: Scalp Management
- **पेज लिंक**: `/scalp`
- **फ़ाइल लिंक**: [src/Pages/Scalp.jsx#L461-L470](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Scalp.jsx#L461-L470)
- **फ़ील्ड विवरण**:
  - Label: `Mobile *`
  - Name: `mobile`
  - State: `formData.mobile`
  - Input Type: `<input type="tel" pattern="[0-9]{10}" placeholder="10 digit mobile number" ... />`
  - Validation: Required, 10 digits pattern.

#### 7.2 Scalp Search Bar (`/scalp`)
- **पेज नाम**: Scalp Management
- **पेज लिंक**: `/scalp`
- **फ़ाइल लिंक**: [src/Pages/Scalp.jsx#L672-L678](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Scalp.jsx#L672-L678)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search by name, mobile, bed...`
  - State: `search`
  - Filter Logic: Scalp entry mobile filter.

---

### 8. Settings Module

#### 8.1 Profile Settings (`/settings`)
- **पेज नाम**: Profile & Application Settings
- **पेज लिंक**: `/settings`
- **फ़ाइल लिंक**: [src/Pages/Setting.jsx#L466-L475](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Setting.jsx#L466-L475)
- **फ़ील्ड विवरण**:
  - Label: `Mobile Number` (with Phone icon)
  - Name: `mobile_no`
  - State: `formData.mobile_no`
  - Input Type: `<input type="tel" maxLength="10" placeholder="Enter 10-digit mobile number" disabled ... />`
  - State: एडिट मोड में इनपुट फील्ड के रूप में दिखता है (डिसेबल्ड)।

---

### 9. Certificates Module

#### 9.1 Fitness Certificate Add Modal (`/fitness-certificate`)
- **पेज नाम**: Fitness Certificate Management
- **पेज लिंक**: `/fitness-certificate`
- **फ़ाइल लिंक**: [src/Pages/Fiteness_certificate.jsx#L631-L640](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Fiteness_certificate.jsx#L631-L640)
- **फ़ील्ड विवरण**:
  - Label: `Mobile No *`
  - Name: `mobile_no`
  - State: `formData.mobile_no`
  - Input Type: `<input type="tel" pattern="[0-9]{10}" placeholder="10 digit mobile number" ... />`
  - Validation: Required, 10 digits pattern.

#### 9.2 Fitness Certificate Search Bar (`/fitness-certificate`)
- **पेज नाम**: Fitness Certificate Management
- **पेज लिंक**: `/fitness-certificate`
- **फ़ाइल लिंक**: [src/Pages/Fiteness_certificate.jsx#L970-L976](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Fiteness_certificate.jsx#L970-L976)
- **फ़ील्ड विवरण**:
  - Placeholder: `Search by name, mobile, referrer...`
  - State: `search`
  - Filter Logic: Certificate search by mobile.

#### 9.3 Discharge Certificate Form (`/discharge/new`, `/discharge/ipd/:ipdId`, `/discharge/edit/:dischargeId`)
- **पेज नाम**: Discharge Certificate Form
- **पेज लिंक**: `/discharge/new`, `/discharge/ipd/:ipdId`, `/discharge/edit/:dischargeId`
- **फ़ाइल लिंक**: [src/Pages/DischargeCertificate/DischargeForm.jsx#L359-L361](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/DischargeCertificate/DischargeForm.jsx#L359-L361)
- **फ़ील्ड विवरण**:
  - Label: `Mobile *`
  - Name: `mobile`
  - State: `formData.mobile`
  - Input Type: `<input type="tel" pattern="[0-9]{10}" placeholder="10 digit mobile" ... />`
  - Validation: Required, 10 digits pattern.

---

### 10. Authentication Module

#### 10.1 Admin Login Page (`/login`)
- **पेज नाम**: Admin / User Login
- **पेज लिंक**: `/login`
- **फ़ाइल लिंक**: [src/Pages/Login.jsx#L176-L186](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Login.jsx#L176-L186)
- **फ़ील्ड विवरण**:
  - Label: `Email / Mobile`
  - Placeholder: `Enter Email`
  - State: `identifier`
  - Input Type: `<input type="text" ... />`
  - Backend Logic: `src/services/auth.services.js` में ईमेल या मोबाइल नंबर दोनों से लॉगिन सपोर्टेड है (`mobile === rawIdentifier`).

---

## 📋 संबंधित डिस्प्ले / प्रिंट / एक्सपोर्ट स्थान (Read-Only Views, Prints & Reports)

संपूर्णता के लिए, नीचे वे स्थान भी दिए गए हैं जहाँ मोबाइल नंबर प्रदर्शित, प्रिंट या एक्सपोर्ट होता है:

1. **OPD Prescription View**: [src/Opd/OpdPrescription.jsx#L254](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/OpdPrescription.jsx#L254) (Route: `/opd-prescription/:id`)
2. **OPD Patient Top Sticky Header**: [src/Opd/OpdCommonInfo.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Opd/OpdCommonInfo.jsx)
3. **IPD Patient Top Sticky Header**: [src/Ipd/IpdCommonInfo.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdCommonInfo.jsx)
4. **IPD Patient Details View**: [src/Ipd/IpdView.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdView.jsx) (Route: `/view-ipd/:id`)
5. **IPD Hospital Service Billing**: [src/Ipd/IpdBill/HospitalServiceBilling.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdBill/HospitalServiceBilling.jsx) (Route: `/ipd-bill/:id`)
6. **IPD Bill PDF Generation**: [src/Ipd/IpdBill/BillPdfGenerate.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Ipd/IpdBill/BillPdfGenerate.jsx)
7. **Staff Profile View**: [src/Staff/StaffDetail.jsx#L191](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Staff/StaffDetail.jsx#L191) (Route: `/view-staff/:staffId`)
8. **Staff Transactions Detail**: [src/StaffTransaction/staffTransactionDetail.jsx#L150](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/StaffTransaction/staffTransactionDetail.jsx#L150) (Route: `/staff-transactions-detail/:staffId`)
9. **Doctor Profile View**: [src/Pages/DoctorView.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/DoctorView.jsx) (Route: `/doctor-view/:id`)
10. **Discharge Certificates Table Column**: [src/Pages/DischargeCertificate/DischargeIpd.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/DischargeCertificate/DischargeIpd.jsx) (Route: `/discharge-ipd`)
11. **Discharge Certificate Details View**: [src/Pages/DischargeCertificate/DischargeIpdView.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/DischargeCertificate/DischargeIpdView.jsx) (Route: `/discharge-ipd/view/:id`)
12. **Fitness Certificate Details View**: [src/Pages/FitnessView.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/FitnessView.jsx) (Route: `/fitness-view/:id`)
13. **Reports Module (Excel & PDF Export)**: [src/Pages/Reports.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Reports.jsx) (Route: `/reports`)
14. **Discharge Certificate Print Utility**: [src/utils/dischargePrint.js](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/utils/dischargePrint.js)
15. **Fitness Certificate Print Utility**: [src/utils/fitnessPrint.js](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/utils/fitnessPrint.js)
16. **Home / Doctor Contact Info**: [src/Pages/Home.jsx](file:///c:/Users/nitin/OneDrive/Desktop/jatin/hayat/src/Pages/Home.jsx) (Route: `/home`)

---

## 🛡️ 10-Digit Limit & Validation Rules (लागू किए गए वैलिडेशन नियम)

प्रोजेक्ट के सभी मोबाइल नंबर इनपुट फ़ील्ड्स में निम्नलिखित सुरक्षा और वैलिडेशन नियम लागू किए गए हैं:

1. **Max Length (10 Digits)**:
   - सभी मोबाइल इनपुट्स पर `maxLength="10"` सेट किया गया है, जिससे 10 अंकों से अधिक टाइप नहीं किया जा सकता।
2. **Numbers Only Sanitization**:
   - `onChange` हैंडलर में `value.replace(/\D/g, "").slice(0, 10)` लगाया गया है, जिससे केवल संख्यात्मक अंक (0-9) ही दर्ज किए जा सकते हैं (अक्षर या विशेष वर्ण स्वतः हट जाते हैं)।
3. **Strict 10-Digit Validation on Submit / Blur**:
   - फॉर्म सबमिट या फ़ील्ड से बाहर निकलते समय (onBlur / onSubmit) यह सुनिश्चित किया गया है कि मोबाइल नंबर ठीक **10 अंकों** का होना चाहिए। यदि अंक 10 से कम हैं तो स्पष्ट एरर मैसेज प्रदर्शित होता है:
     - *"Mobile number must be exactly 10 digits"* / *"Please enter a valid 10-digit mobile number"*
4. **Search Filters Protection**:
   - IPD में जब ड्रॉपडाउन से "Mobile Number" चुना जाता है, तो सर्च इनपुट भी अधिकतम 10 अंकों और केवल संख्याओं तक सीमित रहता है।

