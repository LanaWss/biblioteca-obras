Get-Content .env | ForEach-Object {
  if ($_ -match '^(SMTP_[A-Z_]+|EMAIL_[A-Z_]+|RESEND_API_KEY)=') {
    ($_ -split '=', 2)[0]
  }
}
