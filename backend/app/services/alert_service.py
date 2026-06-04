import requests
from sqlalchemy.orm import Session
from .. import models
from ..config import settings

class AlertService:
    @staticmethod
    def create_alert(db: Session, source: str, message: str, severity: str) -> models.Alert:
        # Create and save in DB
        db_alert = models.Alert(
            source=source,
            message=message,
            severity=severity,
            resolved=False
        )
        db.add(db_alert)
        db.commit()
        db.refresh(db_alert)

        # Send integration alerts
        AlertService.send_external_alerts(source, message, severity)

        return db_alert

    @staticmethod
    def send_external_alerts(source: str, message: str, severity: str):
        # 1. Telegram Webhook Send
        if settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_CHAT_ID:
            try:
                text = f"🚨 *[DevOpsGPT ALERT]* 🚨\n\n*Source:* {source}\n*Severity:* {severity}\n*Message:* {message}"
                url = f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
                payload = {
                    "chat_id": settings.TELEGRAM_CHAT_ID,
                    "text": text,
                    "parse_mode": "Markdown"
                }
                # Non-blocking, simple timeout
                requests.post(url, json=payload, timeout=3)
            except Exception as e:
                print(f"Error sending Telegram notification: {e}")

        # 2. Email Notification (Mocked to Console)
        print(f"[INTEGRATION ALERT] Source: {source} | Severity: {severity} | Message: {message}")
        if settings.SMTP_SENDER:
            print(f"[MOCK SMTP EMAIL SENT] From: {settings.SMTP_SENDER} | Subject: DevOpsGPT {severity} alert: {source}")
