import os

class Settings:
    PROJECT_NAME: str = "DevOpsGPT - AI Powered Copilot"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./devops_gpt.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "devops_gpt_super_secret_cyberpunk_key_2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    
    # AI Config
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    
    # Alert Configs
    TELEGRAM_BOT_TOKEN: str = os.getenv("TELEGRAM_BOT_TOKEN", "")
    TELEGRAM_CHAT_ID: str = os.getenv("TELEGRAM_CHAT_ID", "")
    
    # Email SMTP (Mocked)
    SMTP_SERVER: str = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_SENDER: str = os.getenv("SMTP_SENDER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")

settings = Settings()
