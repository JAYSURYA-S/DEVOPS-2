from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import random

from ..database import get_db
from .. import models, schemas
from .auth import get_current_user
from ..services.docker_service import DockerService
from ..services.k8s_service import K8sService

router = APIRouter(prefix="/api/monitoring", tags=["Deployment Monitoring Dashboard"])

@router.get("/metrics", response_model=schemas.TelemetryMetrics)
def get_telemetry_metrics(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    containers = DockerService.get_containers(db)
    pods = K8sService.get_pods(db)
    alerts = db.query(models.Alert).filter(models.Alert.resolved == False).all()

    # Calculate counts
    running_containers = sum(1 for c in containers if c.status == "running")
    stopped_containers = sum(1 for c in containers if c.status == "stopped")
    restarting_containers = sum(1 for c in containers if c.status == "restarting")
    
    unhealthy_pods = sum(1 for p in pods if p.status in ["CrashLoopBackOff", "ImagePullBackOff", "Pending"])
    
    # Calculate health score: 100 - penalties
    penalty = (stopped_containers * 8) + (restarting_containers * 5) + (unhealthy_pods * 12) + (len(alerts) * 4)
    health_score = max(5, min(100, 100 - penalty))

    # Add small realistic fluctuation to make charts look alive
    drift_cpu = random.randint(-4, 4)
    drift_ram = random.randint(-2, 2)
    
    # Calculate simulated system resource usage
    base_cpu = 20 + (running_containers * 6) + (restarting_containers * 15)
    base_ram = 30 + (running_containers * 8) + (restarting_containers * 5)
    
    cpu_overall = max(10, min(98, base_cpu + drift_cpu))
    ram_overall = max(15, min(95, base_ram + drift_ram))

    return {
        "cpu_overall": cpu_overall,
        "ram_overall": ram_overall,
        "running_containers": running_containers,
        "stopped_containers": stopped_containers,
        "unhealthy_pods": unhealthy_pods,
        "total_alerts": len(alerts),
        "health_score": health_score
    }

@router.get("/containers", response_model=List[schemas.ContainerStatusResponse])
def get_containers(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Retrieve containers and apply random micro-fluctuations to CPU/RAM to simulate live traffic
    containers = DockerService.get_containers(db)
    for c in containers:
        if c.status == "running":
            c.cpu_usage = max(1, min(99, c.cpu_usage + random.randint(-2, 2)))
            c.ram_usage = max(10, min(1024, c.ram_usage + random.randint(-5, 5)))
    db.commit()
    return containers

@router.post("/containers/{container_id}/action")
def run_container_action(
    container_id: str,
    req: schemas.ContainerActionRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Only Admin or Operator can toggle container states
    if current_user.role not in ["Admin", "Operator"]:
        raise HTTPException(status_code=403, detail="Role does not have permission to execute container operations.")

    result = DockerService.perform_action(db, container_id, req.action)
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])
    return result

@router.get("/pods", response_model=List[schemas.K8sPodStatusResponse])
def get_pods(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    pods = K8sService.get_pods(db)
    # Apply minor changes to telemetry
    for p in pods:
        if p.status == "Running":
            p.cpu = max(5, min(500, p.cpu + random.randint(-8, 8)))
            p.memory = max(10, min(1024, p.memory + random.randint(-3, 3)))
    db.commit()
    return pods

@router.get("/pods/{pod_name}/diagnose")
def diagnose_pod(
    pod_name: str,
    status: str,
    current_user: models.User = Depends(get_current_user)
):
    return K8sService.get_diagnostics(pod_name, status)

@router.post("/pods/{pod_name}/fix")
def fix_pod_issues(
    pod_name: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if current_user.role not in ["Admin", "Operator"]:
        raise HTTPException(status_code=403, detail="Insufficient access rights to perform recovery script.")
    
    result = K8sService.fix_pod(db, pod_name)
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])
    return result
