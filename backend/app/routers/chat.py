from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from .. import models, schemas
from .auth import get_current_user
from ..services.ai_service import AIService

router = APIRouter(prefix="/api/chat", tags=["AI Copilot Chat"])

@router.post("/ask", response_model=schemas.ChatMessageResponse)
def ask_question(
    req: schemas.ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Save User message
    user_msg = models.ChatMessage(
        username=current_user.username,
        sender="user",
        message=req.message
    )
    db.add(user_msg)
    db.commit()

    # Get copilot response
    copilot_text = AIService.get_copilot_response(req.message)

    # Save Bot message
    bot_msg = models.ChatMessage(
        username="DevOpsGPT",
        sender="bot",
        message=copilot_text
    )
    db.add(bot_msg)
    db.commit()
    db.refresh(bot_msg)

    return bot_msg

@router.get("/history", response_model=List[schemas.ChatMessageResponse])
def get_chat_history(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Retrieve last 50 chat messages
    messages = db.query(models.ChatMessage).order_by(models.ChatMessage.created_at.asc()).limit(50).all()
    return messages

@router.post("/clear")
def clear_chat_history(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Clear only allows Admins or Operators
    if current_user.role not in ["Admin", "Operator"]:
        raise HTTPException(status_code=403, detail="Insufficient permissions to clear history.")
    db.query(models.ChatMessage).delete()
    db.commit()
    return {"message": "Chat history cleared successfully."}
