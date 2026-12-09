# Translation Review Guide (`am` & `om`)

Every Amharic (`messages/am.json`) and Afaan Oromo (`messages/om.json`) string below should be reviewed by a native speaker with clinical familiarity in Ethiopian healthcare before production launch. Where standardized local clinical terminology can vary by region or facility, the English term has been retained in brackets `[...]` or `(...)` for clarity and safety.

## High-Priority Clinical & Medical Terminology

| Namespace / Key | English | Amharic (`am`) | Afaan Oromo (`om`) | Review Notes |
| --- | --- | --- | --- | --- |
| `medicalHistory.title` | Medical History | የሕክምና ታሪክ (Medical History) | Seenaa Yaalaa (Medical History) | Confirm preferred patient-facing phrase in Ethiopian hospitals |
| `medicalHistory.conditionLabel` | Condition Name | የሁኔታው ስም (Condition Name) | Maqaa Haala Fayyaa (Condition Name) | Verify if "የበሽታ/የጤና ሁኔታ" / "Haala Dhukkubaa" is clearer |
| `medicalHistory.conditionPlaceholder` | e.g., Hypertension, Type 2 Diabetes | ለምሳሌ፦ ደም ግፊት (Hypertension)፣ ስኳር (Diabetes) | Fkn: Dhiibbaa Dhiigaa (Hypertension), Dhukkuba Sukkaaraa (Diabetes) | Confirm clinical patient phrasing |
| `doctors.reasonLabel` | Reason for Visit | የጉብኝት ምክንያት / ምልክቶች (Symptoms) | Sababa Daawwannaa / Mallattoolee (Symptoms) | Verify symptom terminology |
| `landing.pillarPrescriptionsTitle` | Digital Prescriptions | ዲጂታል የመድኃኒት ማዘዣ (Prescription) | Ajaja Qorichaa Dijitaalaa (Prescription) | Confirm "የመድኃኒት ማዘዣ" / "Ajaja Qorichaa" |
| `doctors.bookTitle` | Book Appointment | ቀጠሮ ይያዙ (Book Appointment) | Beellama Qabadhu (Book Appointment) | Confirm natural phrasing for scheduling |
| `consultation.title` | Consultation Room | የምክክር ክፍል (Consultation Room) | Kutaa Marii (Consultation Room) | Verify "ምክክር" vs "ሕክምና" / "Marii" vs "Yaala" |
| `statuses.*` | Pending, Confirmed, Scheduled, Ongoing, Completed, Cancelled, No-show | በመጠባበቅ ላይ, የተረጋገጠ, የተያዘ, በሂደት ላይ, የተጠናቀቀ, የተሰረዘ, ያልተገኘ | Eegaa jira, Mirkanaa'eera, Qabameera, Adeemsa irra, Xumurameera, Haqameera, Hin argamne | Verify status badge clarity |

## Doctor Specializations (`specializations.*`)

All 15 items in `specializations.*` keep the English specialty name in parentheses and require native clinician verification:
- `generalPractitioner` — ጠቅላላ ሐኪም / Doktoora Waliigalaa
- `cardiology` — የልብ ሕክምና / Yaala Onnee
- `dermatology` — የቆዳ ሕክምና / Yaala Gogaa
- `psychiatry` — የአእምሮ ጤና ሕክምና / Yaala Fayyaa Sammuu
- `orthopedics` — የአጥንት ሕክምና / Yaala Lafee
- `pediatrics` — የሕፃናት ሕክምና / Yaala Daa'immanii
- `obstetricsGynecology` — የማህፀንና ጽንስ ሕክምና / Yaala Gadameessaa fi Ulfaa
- `neurology` — የነርቭ ሕክምና / Yaala Narvii
- `oncology` — የካንሰር ሕክምና / Yaala Kaansarii
- `pulmonology` — የሳንባ ሕክምና / Yaala Sombaa
- `gastroenterology` — የሆድና አንጀት ሕክምና / Yaala Garaachaa fi Mar'imaanii
- `endocrinology` — የሆርሞንና ስኳር ሕክምና / Yaala Hormoonii fi Sukkaaraa
- `rheumatology` — የመገጣጠሚያ ሕክምና / Yaala Buusaa Lafee
- `nephrology` — የኩላሊት ሕክምና / Yaala Kalee
- `urology` — የሽንት ቧንቧ ሕክምና / Yaala Ujummoo Fincaanii

## Article Categories (`articleCategories.*`) & UI Chrome
- `articleCategories.preventiveCare`, `articleCategories.diseaseManagement`, `articleCategories.nutrition`, `articleCategories.mentalHealth` keep English terms in parentheses for native editor confirmation.
- `auth.*`, `nav.*`, `theme.*`, `language.*`, `errors.*`, `validation.*`: review tone and politeness register (formal/respectful "እርስዎ" in Amharic and plural/polite "keessan" in Afaan Oromo).
- `doctors.verificationStatus.*`, `doctors.submitForVerification`, `admin.*`, `appointments.confirmAction`, `appointments.completeAction`, `appointments.noShowAction`, `articles.consultDoctorPrompt`: verify natural Ethiopian clinical/regulatory wording for doctor license verification ("የሕክምና ፈቃድ" / "hayyama yaalaa") and appointment statuses ("አልተገኘም" / "Hin Argamne" for No-Show).
