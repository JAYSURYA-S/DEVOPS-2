import re
from typing import List, Dict, Any

class SecurityScanner:
    SECRETS_PATTERNS = {
        "AWS API Key": r"(?:AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|aws_key)\s*[:=]\s*['\"]?(AKIA[A-Z0-9]{16}|[A-Za-z0-9+/]{40})['\"]?",
        "Generic Secret / Token": r"(?:secret|token|password|passwd|apiKey|api_key|client_secret)\s*[:=]\s*['\"]?([A-Za-z0-9_\-\.\~]{16,80})['\"]?",
        "Private Key": r"-----BEGIN (?:RSA|EC|DSA|GPG|OPENSSH) PRIVATE KEY-----",
        "Slack Webhook": r"https://hooks\.slack\.com/services/T[A-Z0-9]+/B[A-Z0-9]+/[A-Za-z0-9]+",
        "Database Connection URI": r"(mongodb(?:\+srv)?|postgres|postgresql|mysql|mssql):\/\/[^:\s]+:[^@\s]+@[^\s]+"
    }

    @staticmethod
    def audit_content(filename: str, content: str) -> List[Dict[str, Any]]:
        vulnerabilities = []

        # 1. Scan for secrets
        for secret_name, pattern in SecurityScanner.SECRETS_PATTERNS.items():
            matches = re.finditer(pattern, content, re.IGNORECASE)
            for m in matches:
                # Obfuscate the secret
                full_match = m.group(0)
                # Ensure we are not matching generic common keywords without actual secrets
                if "secret" in secret_name.lower() or "token" in secret_name.lower():
                    # Check if match is just a placeholder like "mysecret" or "TODO"
                    val = m.group(1) if len(m.groups()) > 0 else ""
                    if val.lower() in ["placeholder", "todo", "change_me", "your_secret", "dummy", "secret", "password"]:
                        continue
                
                vulnerabilities.append({
                    "category": "Secret Exposure",
                    "target": filename,
                    "description": f"Exposed credential pattern detected ({secret_name}). Reference match: {full_match[:25]}...",
                    "severity": "Critical",
                    "suggestion": "Extract this secret into a secure secret manager (e.g. AWS Secrets Manager, HashiCorp Vault, Kubernetes Secrets) and exclude it from source control."
                })

        # 2. Scan Docker configs
        if filename.endswith("Dockerfile"):
            # Check for USER root or no user specified
            if "USER" not in content:
                vulnerabilities.append({
                    "category": "Unsafe Config",
                    "target": filename,
                    "description": "No user specified in Dockerfile. By default, containers run as root.",
                    "severity": "High",
                    "suggestion": "Add a non-root user in the Dockerfile (e.g., 'RUN useradd -u 8888 appuser && USER appuser') to restrict container privileges."
                })
            elif "USER root" in content:
                vulnerabilities.append({
                    "category": "Unsafe Config",
                    "target": filename,
                    "description": "Explicitly running as USER root in Dockerfile.",
                    "severity": "Medium",
                    "suggestion": "Avoid running containers as root. Configure a lower-privileged user for executing the application workload."
                })
            # Check for caching / update issues
            if "apt-get update" in content and "apt-get install" not in content:
                vulnerabilities.append({
                    "category": "Vulnerable Dependency",
                    "target": filename,
                    "description": "Dockerfile uses 'apt-get update' without a corresponding package install in the same RUN instruction.",
                    "severity": "Low",
                    "suggestion": "Combine 'apt-get update && apt-get install -y ...' to avoid layer caching issues."
                })

        elif "docker-compose" in filename.lower() or filename.endswith(".yml") or filename.endswith(".yaml"):
            # Check for privileged mode
            if "privileged: true" in content:
                vulnerabilities.append({
                    "category": "Unsafe Config",
                    "target": filename,
                    "description": "Docker container configured with 'privileged: true'. This grants the container full access to the host.",
                    "severity": "Critical",
                    "suggestion": "Disable privileged mode. Map specific linux capabilities instead (using 'cap_add') to enforce the principle of least privilege."
                })
            # Check for host networking
            if "network_mode: host" in content or "network_mode: \"host\"" in content:
                vulnerabilities.append({
                    "category": "Unsafe Config",
                    "target": filename,
                    "description": "Docker container configured with host networking ('network_mode: host').",
                    "severity": "Medium",
                    "suggestion": "Use standard docker bridge networks or custom overlay networks instead of exposing the host network interface directly."
                })
            # Check for weak passwords in compose
            weak_passwords = ["123456", "admin", "password", "root", "nopassword", "postgres", "mysql"]
            for wp in weak_passwords:
                if re.search(fr"password\s*:\s*['\"]?{wp}['\"]?", content, re.IGNORECASE):
                    vulnerabilities.append({
                        "category": "Weak Credentials",
                        "target": filename,
                        "description": f"Weak default password value '{wp}' found in configuration.",
                        "severity": "High",
                        "suggestion": "Use strong, randomly-generated credentials. Avoid deploying containers with default or easily-guessable passwords."
                    })

        return vulnerabilities
