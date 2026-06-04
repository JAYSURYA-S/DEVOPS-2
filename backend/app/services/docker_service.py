import os
from datetime import datetime
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from .. import models

class DockerService:
    @staticmethod
    def get_containers(db: Session) -> List[models.ContainerStatus]:
        # Sync with SQLite to store states
        containers = db.query(models.ContainerStatus).all()
        if not containers:
            # Seed default mock containers
            default_containers = [
                {
                    "container_id": "d1e57c6b901a",
                    "name": "nginx-api-gateway",
                    "image": "nginx:alpine",
                    "status": "running",
                    "health": "healthy",
                    "cpu_usage": 2,
                    "ram_usage": 45,
                    "ports": "80:80, 443:443"
                },
                {
                    "container_id": "f8a7e3d2c1b0",
                    "name": "auth-service-node",
                    "image": "node:18-alpine",
                    "status": "running",
                    "health": "healthy",
                    "cpu_usage": 12,
                    "ram_usage": 180,
                    "ports": "3000:3000"
                },
                {
                    "container_id": "c9e8b7a6d5f4",
                    "name": "payment-api-python",
                    "image": "python:3.10-slim",
                    "status": "running",
                    "health": "healthy",
                    "cpu_usage": 8,
                    "ram_usage": 110,
                    "ports": "8000:8000"
                },
                {
                    "container_id": "a1b2c3d4e5f6",
                    "name": "postgres-database",
                    "image": "postgres:15-alpine",
                    "status": "running",
                    "health": "healthy",
                    "cpu_usage": 5,
                    "ram_usage": 320,
                    "ports": "5432:5432"
                },
                {
                    "container_id": "b2c3d4e5f6a7",
                    "name": "redis-cache-server",
                    "image": "redis:7-alpine",
                    "status": "stopped",
                    "health": "unhealthy",
                    "cpu_usage": 0,
                    "ram_usage": 0,
                    "ports": "6379:6379"
                },
                {
                    "container_id": "e5f6a7b2c3d4",
                    "name": "worker-queue-handler",
                    "image": "python:3.10-slim",
                    "status": "restarting",
                    "health": "unhealthy",
                    "cpu_usage": 45,
                    "ram_usage": 95,
                    "ports": ""
                }
            ]
            for c in default_containers:
                db_c = models.ContainerStatus(**c)
                db.add(db_c)
            db.commit()
            containers = db.query(models.ContainerStatus).all()

        return containers

    @staticmethod
    def perform_action(db: Session, container_id: str, action: str) -> Dict[str, Any]:
        container = db.query(models.ContainerStatus).filter(models.ContainerStatus.container_id == container_id).first()
        if not container:
            return {"success": False, "message": f"Container {container_id} not found."}

        action = action.lower()
        if action == "restart":
            container.status = "running"
            container.health = "healthy"
            container.cpu_usage = 4  # reset to lower usage
            container.ram_usage = 85 # reset
        elif action == "stop":
            container.status = "stopped"
            container.health = "unhealthy"
            container.cpu_usage = 0
            container.ram_usage = 0
        elif action == "start":
            container.status = "running"
            container.health = "healthy"
            container.cpu_usage = 5
            container.ram_usage = 90

        db.commit()
        db.refresh(container)
        return {
            "success": True, 
            "message": f"Container {container.name} successfully {action}ed.",
            "container": {
                "container_id": container.container_id,
                "name": container.name,
                "status": container.status,
                "health": container.health
            }
        }
