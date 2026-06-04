from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from .. import models, schemas
from .auth import get_current_user, check_role
from ..config import settings

router = APIRouter(prefix="/api/alerts", tags=["System Alerting Module"])

@router.get("", response_model=List[schemas.AlertResponse])
def get_alerts(
    resolved: Optional[bool] = None,
    severity: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.Alert)
    if resolved is not None:
        query = query.filter(models.Alert.resolved == resolved)
    if severity is not None:
        query = query.filter(models.Alert.severity == severity)
        
    alerts = query.order_by(models.Alert.created_at.desc()).all()
    
    # Seed default alerts if empty
    if not alerts:
        default_alerts = [
            {
                "source": "Kubernetes Cluster",
                "message": "Pod payment-processor-54fc74bc-d8f99 is stuck in CrashLoopBackOff.",
                "severity": "Critical",
                "resolved": False
            },
            {
                "source": "Docker Daemon",
                "message": "Container redis-cache-server is unhealthy or stopped.",
                "severity": "Warning",
                "resolved": False
            },
            {
                "source": "Security Scanner",
                "message": "Exposed Private Key pattern detected in config file setup.env.",
                "severity": "High",
                "resolved": False
            }
        ]
        for a in default_alerts:
            db_a = models.Alert(**a)
            db.add(db_a)
        db.commit()
        alerts = db.query(models.Alert).order_by(models.Alert.created_at.desc()).all()

    return alerts

@router.post("/{alert_id}/resolve")
def resolve_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Only Admin or Operator can resolve alerts
    if current_user.role not in ["Admin", "Operator"]:
        raise HTTPException(status_code=403, detail="Insufficient authorization to clear incident alerts.")

    alert = db.query(models.Alert).filter(models.Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert incident not found.")
        
    alert.resolved = True
    db.commit()
    return {"message": f"Alert {alert_id} marked as resolved."}

@router.post("/settings")
def update_alert_settings(
    payload: dict,
    current_user: models.User = Depends(check_role(["Admin"]))
):
    # Dynamically update the configuration in-memory for testing
    settings.TELEGRAM_BOT_TOKEN = payload.get("telegram_bot_token", settings.TELEGRAM_BOT_TOKEN)
    settings.TELEGRAM_CHAT_ID = payload.get("telegram_chat_id", settings.TELEGRAM_CHAT_ID)
    settings.SMTP_SENDER = payload.get("smtp_sender", settings.SMTP_SENDER)
    settings.SMTP_SERVER = payload.get("smtp_server", settings.SMTP_SERVER)
    settings.SMTP_PORT = int(payload.get("smtp_port", settings.SMTP_PORT))
    
    return {
        "success": True, 
        "message": "Alert notification settings updated successfully.",
        "configs": {
            "telegram_bot_token_configured": bool(settings.TELEGRAM_BOT_TOKEN),
            "telegram_chat_id_configured": bool(settings.TELEGRAM_CHAT_ID),
            "smtp_sender": settings.SMTP_SENDER,
            "smtp_server": settings.SMTP_SERVER
        }
    }
