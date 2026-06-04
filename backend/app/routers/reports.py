from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime

from ..database import get_db
from .. import models, schemas
from .auth import get_current_user
from ..services.docker_service import DockerService
from ..services.k8s_service import K8sService

router = APIRouter(prefix="/api/reports", tags=["Reports Module"])

@router.get("/summary")
def get_report_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    containers = DockerService.get_containers(db)
    pods = K8sService.get_pods(db)
    alerts = db.query(models.Alert).all()
    security_issues = db.query(models.SecurityIssue).all()
    log_history = db.query(models.LogAnalysis).limit(10).all()

    # Calculate status counts
    running_containers = sum(1 for c in containers if c.status == "running")
    stopped_containers = sum(1 for c in containers if c.status == "stopped")
    unhealthy_pods = sum(1 for p in pods if p.status in ["CrashLoopBackOff", "ImagePullBackOff", "Pending"])
    
    unresolved_alerts = sum(1 for a in alerts if not a.resolved)
    critical_security = sum(1 for s in security_issues if s.severity == "Critical")

    # Generate custom AI recommendations list for the report
    recommendations = [
        {
            "id": 1,
            "type": "Optimization",
            "target": "redis-cache-server",
            "suggestion": "Currently STOPPED. Container resource configuration has no CPU limits. Configure max memory 512MB and CPU quota 0.5 to prevent host resource starvation.",
            "impact": "Medium"
        },
        {
            "id": 2,
            "type": "Security",
            "target": "docker-compose.yml",
            "suggestion": "Container 'payment-gateway' runs with 'privileged: true'. Remove privileged access and define 'cap_add' for SYS_TIME and NET_ADMIN.",
            "impact": "Critical"
        },
        {
            "id": 3,
            "type": "Kubernetes",
            "target": "payment-processor-54fc74bc-d8f99",
            "suggestion": "Pod exhibits CrashLoopBackOff due to a missing DB connection secret environment mapping. Verify ConfigMap bindings.",
            "impact": "High"
        }
    ]

    return {
        "report_id": f"REP-{datetime.now().strftime('%Y%m%d')}-{random_id()}",
        "generated_at": datetime.now().isoformat(),
        "generated_by": current_user.username,
        "metrics": {
            "containers_total": len(containers),
            "containers_running": running_containers,
            "containers_stopped": stopped_containers,
            "pods_total": len(pods),
            "pods_unhealthy": unhealthy_pods,
            "unresolved_alerts": unresolved_alerts,
            "security_vulnerabilities": len(security_issues),
            "critical_security": critical_security
        },
        "incidents": [
            {
                "id": a.id,
                "source": a.source,
                "message": a.message,
                "severity": a.severity,
                "resolved": a.resolved,
                "created_at": a.created_at.isoformat() if a.created_at else None
            } for a in alerts if not a.resolved
        ],
        "container_list": [
            {
                "name": c.name,
                "status": c.status,
                "health": c.health,
                "image": c.image
            } for c in containers
        ],
        "kubernetes_pod_list": [
            {
                "pod_name": p.pod_name,
                "namespace": p.namespace,
                "status": p.status,
                "restarts": p.restarts
            } for p in pods
        ],
        "security_findings": [
            {
                "category": s.category,
                "target": s.target,
                "severity": s.severity,
                "description": s.description
            } for s in security_issues
        ],
        "log_analyses_summary": [
            {
                "filename": l.filename,
                "severity": l.severity,
                "summary": l.summary
            } for l in log_history
        ],
        "ai_recommendations": recommendations
    }

def random_id():
    import random
    import string
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
