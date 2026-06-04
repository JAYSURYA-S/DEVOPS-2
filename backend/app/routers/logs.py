from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from .. import models, schemas
from .auth import get_current_user, check_role
from ..services.log_analyzer import LogAnalyzer
from ..services.alert_service import AlertService

router = APIRouter(prefix="/api/logs", tags=["Log Analyzer Engine"])

@router.post("/upload", response_model=schemas.LogAnalysisResponse)
async def upload_log(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Only Admin or Operator can upload/analyze
    if current_user.role not in ["Admin", "Operator"]:
        raise HTTPException(status_code=403, detail="Insufficient privileges to upload files.")

    if not file.filename.endswith((".log", ".txt")):
        raise HTTPException(status_code=400, detail="Only .log and .txt files are supported.")

    content = await file.read()
    try:
        log_text = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File encoding must be UTF-8.")

    # Perform analysis
    result = LogAnalyzer.analyze(log_text)

    # Save in DB
    db_analysis = models.LogAnalysis(
        filename=file.filename,
        summary=result["summary"],
        severity=result["severity"],
        detected_issues=result["detected_issues"]
    )
    db.add(db_analysis)
    db.commit()
    db.refresh(db_analysis)

    # If critical/high, generate an alert
    if result["severity"] in ["High", "Critical"]:
        AlertService.create_alert(
            db=db,
            source=f"Log Analyzer ({file.filename})",
            message=f"Log analysis found {len(result['detected_issues'])} errors. Highest severity: {result['severity']}.",
            severity=result["severity"]
        )

    return db_analysis

@router.get("/history", response_model=List[schemas.LogAnalysisResponse])
def get_log_history(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return db.query(models.LogAnalysis).order_by(models.LogAnalysis.created_at.desc()).all()

@router.get("/search")
def search_logs(
    query: str = Query("", description="Text pattern to search for in logs"),
    severity: Optional[str] = Query(None, description="Filter by severity"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Retrieve all log analyses
    analyses = db.query(models.LogAnalysis).all()
    filtered_results = []

    for a in analyses:
        issues_matched = []
        for issue in (a.detected_issues or []):
            # Check query match
            content_match = not query or query.lower() in issue.get("content", "").lower() or query.lower() in issue.get("issue_type", "").lower()
            # Check severity match
            severity_match = not severity or severity.lower() == issue.get("severity", "").lower()

            if content_match and severity_match:
                issues_matched.append(issue)

        if issues_matched or (not query and not severity):
            # If no query specified, return all. Otherwise return only if has matches
            filtered_results.append({
                "id": a.id,
                "filename": a.filename,
                "summary": a.summary,
                "severity": a.severity,
                "created_at": a.created_at,
                "matched_issues": issues_matched
            })

    return filtered_results

@router.get("/{log_id}", response_model=schemas.LogAnalysisResponse)
def get_log_details(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    analysis = db.query(models.LogAnalysis).filter(models.LogAnalysis.id == log_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Log analysis record not found.")
    return analysis

@router.delete("/{log_id}")
def delete_log_record(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_role(["Admin"]))
):
    analysis = db.query(models.LogAnalysis).filter(models.LogAnalysis.id == log_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Log analysis record not found.")
    db.delete(analysis)
    db.commit()
    return {"message": "Log analysis record deleted successfully."}
