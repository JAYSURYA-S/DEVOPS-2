from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# Auth Schemas
class UserBase(BaseModel):
    username: str
    role: str

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "Viewer"

class UserResponse(UserBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# Log Schemas
class LogIssue(BaseModel):
    line: int
    content: str
    issue_type: str # OOM, Timeout, Crash, Auth, etc.
    severity: str
    suggestion: str

class LogAnalysisResponse(BaseModel):
    id: int
    filename: str
    summary: str
    severity: str
    detected_issues: List[Dict[str, Any]]
    created_at: datetime
    class Config:
        from_attributes = True

# Chat Schemas
class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(BaseModel):
    id: int
    username: str
    sender: str
    message: str
    created_at: datetime
    class Config:
        from_attributes = True

# Monitoring Schemas
class ContainerStatusResponse(BaseModel):
    id: int
    container_id: str
    name: str
    image: str
    status: str
    health: str
    cpu_usage: int
    ram_usage: int
    ports: Optional[str] = None
    last_updated: datetime
    class Config:
        from_attributes = True

class ContainerActionRequest(BaseModel):
    action: str # start, stop, restart

class K8sPodStatusResponse(BaseModel):
    id: int
    pod_name: str
    namespace: str
    status: str
    restarts: int
    node: str
    cpu: int
    memory: int
    last_updated: datetime
    class Config:
        from_attributes = True

# Security Schemas
class SecurityIssueResponse(BaseModel):
    id: int
    category: str
    target: str
    description: str
    severity: str
    suggestion: str
    created_at: datetime
    class Config:
        from_attributes = True

# Alert Schemas
class AlertResponse(BaseModel):
    id: int
    source: str
    message: str
    severity: str
    resolved: bool
    created_at: datetime
    class Config:
        from_attributes = True

class AlertUpdate(BaseModel):
    resolved: bool

# Metrics Dashboard Schemas
class TelemetryMetrics(BaseModel):
    cpu_overall: int
    ram_overall: int
    running_containers: int
    stopped_containers: int
    unhealthy_pods: int
    total_alerts: int
    health_score: int
