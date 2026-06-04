from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .routers import auth, chat, logs, monitoring, alerts, security, reports

# Automatically create all SQLite tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DevOpsGPT API",
    description="AI Powered DevOps Copilot for Deployment Monitoring and Troubleshooting",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(logs.router)
app.include_router(monitoring.router)
app.include_router(alerts.router)
app.include_router(security.router)
app.include_router(reports.router)

@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "app": "DevOpsGPT Backend Service",
        "version": "1.0.0",
        "docs_url": "/docs"
    }

# Create app/__init__.py as well
with open("c:\\Users\\Hariharan\\Downloads\\DEVOPSS\\backend\\app\\__init__.py", "w") as f:
    pass
