# Supabase Auth Email Templates (English, Amharic, Afaan Oromo)

`app/auth/sign-up/page.tsx` saves the user's active language into `user_metadata.preferred_language` (`"en"`, `"am"`, or `"om"`). Because Supabase Auth configures one template per email type, you can paste the unified Go `text/template` HTML below directly into **Supabase Dashboard → Authentication → Email Templates**.

---

## 1. Confirm Signup (`Confirm signup`)

**Subject**:
`{{ if eq .Data.preferred_language "am" }}የታና ኬር መለያዎን ያረጋግጡ (Confirm TanaCare Account){{ else if eq .Data.preferred_language "om" }}Herrega TanaCare Keessan Mirkaneessaa{{ else }}Confirm your TanaCare account{{ end }}`

**Body (HTML)**:
```html
{{ if eq .Data.preferred_language "am" }}
  <h2>ወደ ታና ኬር (TanaCare) እንኳን ደህና መጡ</h2>
  <p>መለያዎን ለማረጋገጥ እና ቀጠሮዎችን መያዝ ለመጀመር ከታች ያለውን አዝራር ጠቅ ያድርጉ፦</p>
  <p><a href="{{ .ConfirmationURL }}">መለያዬን አረጋግጥ</a></p>
  <p>ይህን መለያ እርስዎ ካልፈጠሩት ይህን ኢሜይል መተው ይችላሉ።</p>
{{ else if eq .Data.preferred_language "om" }}
  <h2>Gara TanaCare'tti Baga Nagaan Dhuftan</h2>
  <p>Herrega keessan mirkaneessuu fi beellama qabachuu jalqabuuf geessituu armaan gadii cuqaasaa:</p>
  <p><a href="{{ .ConfirmationURL }}">Herrega Koo Mirkaneessi</a></p>
  <p>Herrega kana isin hin uumne yoo ta'e imeelii kana dhiisuu dandeessu.</p>
{{ else }}
  <h2>Welcome to TanaCare</h2>
  <p>Click the link below to confirm your email address and activate your TanaCare account:</p>
  <p><a href="{{ .ConfirmationURL }}">Confirm your account</a></p>
  <p>If you did not create this account, you can safely ignore this email.</p>
{{ end }}
```

---

## 2. Reset Password (`Reset password`)

**Subject**:
`{{ if eq .Data.preferred_language "am" }}የታና ኬር የይለፍ ቃልዎን ይቀይሩ (Reset Password){{ else if eq .Data.preferred_language "om" }}Jecha Iccitii TanaCare Haaromsaa{{ else }}Reset your TanaCare password{{ end }}`

**Body (HTML)**:
```html
{{ if eq .Data.preferred_language "am" }}
  <h2>የይለፍ ቃል መቀየሪያ</h2>
  <p>የታና ኬር የይለፍ ቃልዎን ለመቀየር ከታች ያለውን አገናኝ ጠቅ ያድርጉ፦</p>
  <p><a href="{{ .ConfirmationURL }}">የይለፍ ቃል ቀይር</a></p>
  <p>ይህን ጥያቄ እርስዎ ካልላኩት ይህን ኢሜይል ይተውት።</p>
{{ else if eq .Data.preferred_language "om" }}
  <h2>Jecha Iccitii Haaromsuu</h2>
  <p>Jecha iccitii herrega TanaCare keessanii jijjiiruuf geessituu armaan gadii cuqaasaa:</p>
  <p><a href="{{ .ConfirmationURL }}">Jecha Iccitii Haaromsi</a></p>
  <p>Gaaffii kana isin hin ergine yoo ta'e imeelii kana dhiisaa.</p>
{{ else }}
  <h2>Reset your password</h2>
  <p>Click the link below to choose a new password for your TanaCare account:</p>
  <p><a href="{{ .ConfirmationURL }}">Reset password</a></p>
  <p>If you did not request a password reset, you can safely ignore this email.</p>
{{ end }}
```
