from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, JSON
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="Viewer") # Admin, Operator, Viewer
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class LogAnalysis(Base):
    __tablename__ = "log_analyses"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    summary = Column(Text, nullable=True)
    severity = Column(String, default="Low") # Low, Medium, High, Critical
    detected_issues = Column(JSON, nullable=True) # List of dictionaries {line, text, type, suggestion}
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    source = Column(String, nullable=False) # Docker, Kubernetes, System, Security
    message = Column(String, nullable=False)
    severity = Column(String, default="Warning") # Info, Warning, Error, Critical
    resolved = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, nullable=False, default="anonymous")
    sender = Column(String, nullable=False) # user or bot
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ContainerStatus(Base):
    __tablename__ = "container_statuses"
    id = Column(Integer, primary_key=True, index=True)
    container_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    image = Column(String, nullable=False)
    status = Column(String, nullable=False) # running, stopped, restarting
    health = Column(String, default="healthy") # healthy, unhealthy
    cpu_usage = Column(Integer, default=0) # percentage
    ram_usage = Column(Integer, default=0) # MB
    ports = Column(String, nullable=True)
    last_updated = Column(DateTime(timezone=True), onupdate=func.now(), default=func.now())

class K8sPodStatus(Base):
    __tablename__ = "k8s_pod_statuses"
    id = Column(Integer, primary_key=True, index=True)
    pod_name = Column(String, unique=True, index=True, nullable=False)
    namespace = Column(String, default="default")
    status = Column(String, nullable=False) # Running, CrashLoopBackOff, ImagePullBackOff, Pending
    restarts = Column(Integer, default=0)
    node = Column(String, nullable=False)
    cpu = Column(Integer, default=0) # mCPU
    memory = Column(Integer, default=0) # MiB
    last_updated = Column(DateTime(timezone=True), onupdate=func.now(), default=func.now())

class SecurityIssue(Base):
    __tablename__ = "security_issues"
    id = Column(Integer, primary_key=True, index=True)
    category = Column(String, nullable=False) # Secret, Config, Credential, Vulnerability
    target = Column(String, nullable=False) # File or service audited
    description = Column(Text, nullable=False)
    severity = Column(String, default="Medium") # Medium, High, Critical
    suggestion = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
