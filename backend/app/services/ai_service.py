import requests
from typing import str, Any
from ..config import settings

class AIService:
    @staticmethod
    def get_copilot_response(query: str) -> str:
        # If API key is available, attempt to query the Gemini API
        if settings.GEMINI_API_KEY:
            try:
                # We can call the Gemini 1.5/2.0/3.5 API
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
                headers = {"Content-Type": "application/json"}
                payload = {
                    "contents": [{
                        "parts": [{
                            "text": (
                                "You are DevOpsGPT, an expert AI DevOps Copilot. You specialize in Docker, Kubernetes, "
                                "CI/CD pipelines, Prometheus/Grafana monitoring, and system security troubleshooting. "
                                "Provide a clear, detailed, step-by-step markdown response to the following query:\n\n"
                                f"{query}"
                            )
                        }]
                    }]
                }
                response = requests.post(url, json=payload, headers=headers, timeout=10)
                if response.status_code == 200:
                    data = response.json()
                    return data["candidates"][0]["content"]["parts"][0]["text"]
            except Exception as e:
                print(f"Gemini API request failed, reverting to local engine: {e}")

        # Local fallback rule engine
        return AIService._get_local_fallback(query)

    @staticmethod
    def _get_local_fallback(query: str) -> str:
        q = query.lower()
        
        # 1. Kubernetes
        if "kubernetes" in q or "k8s" in q or "pod" in q or "crashloop" in q or "imagepull" in q:
            return (
                "### 🛰️ DevOpsGPT Kubernetes Troubleshooter (Local Fallback Mode)\n\n"
                "I detected a Kubernetes-related query. Here are the most common Kubernetes issues and their solutions:\n\n"
                "#### 1. Pod is stuck in `CrashLoopBackOff`\n"
                "- **Cause:** The application process inside the container started, but crashed repeatedly.\n"
                "- **Diagnose:** Run `kubectl logs <pod-name> --previous` to inspect the error stack trace.\n"
                "- **Resolution:** Check configuration files (missing env variables, database hostnames) or check if your container is running out of memory (check if exit code is `137`).\n\n"
                "#### 2. Pod is stuck in `ImagePullBackOff`\n"
                "- **Cause:** Kubelet cannot fetch the specified docker image.\n"
                "- **Diagnose:** Run `kubectl describe pod <pod-name>` and look at the Events history.\n"
                "- **Resolution:** Check spelling of the image/tag. If it is in a private registry, ensure you created an `imagePullSecrets` configuration and attached it to your Pod specification.\n\n"
                "#### 3. Pod is stuck in `Pending`\n"
                "- **Cause:** Scheduler cannot assign the pod to any node due to insufficient resources or node taint constraints.\n"
                "- **Resolution:** Check node CPU/Memory allocations via `kubectl top nodes`. Adjust CPU/Memory request sizes inside your deployment manifest if needed."
            )
            
        # 2. Docker
        elif "docker" in q or "container" in q or "dockerfile" in q or "compose" in q:
            return (
                "### 🐳 DevOpsGPT Docker Assistant (Local Fallback Mode)\n\n"
                "I detected a Docker-related query. Here is a troubleshooting matrix for Docker:\n\n"
                "#### 1. Container exits immediately with code `137`\n"
                "- **Meaning:** Out-Of-Memory (OOM). The operating system terminated your container to protect host memory.\n"
                "- **Fix:** Adjust your Docker container limits. For Compose, define `deploy.resources.limits.memory` in your service specification.\n\n"
                "#### 2. Bind for 0.0.0.0:PORT failed: Port is already allocated\n"
                "- **Fix:** Another service is listening on that port. Run `netstat -ano | findstr <port>` on Windows or `sudo lsof -i :<port>` on Linux to locate the process ID and terminate it, or change the external port mapping in your `-p` flag (e.g. `-p 8081:80`).\n\n"
                "#### 3. Permission Denied on `/var/run/docker.sock`\n"
                "- **Fix:** The current shell user does not have permission to access the Docker daemon socket. Run `sudo usermod -aG docker $USER` and log back in, or run your commands with elevated rights (sudo)."
            )
            
        # 3. CI/CD
        elif "ci/cd" in q or "pipeline" in q or "github" in q or "jenkins" in q or "gitlab" in q:
            return (
                "### 🔄 DevOpsGPT CI/CD Pipeline Analyzer (Local Fallback Mode)\n\n"
                "I detected a CI/CD-related query. Pipelines typically fail in one of these four areas:\n\n"
                "#### 1. Dependency Resolution Failures\n"
                "- **Problem:** Build fails during `npm install`, `pip install`, or `mvn compile` packages phase.\n"
                "- **Fix:** Ensure lock files (`package-lock.json`, `requirements.txt`) are committed. If pulling from a private registry (e.g. JFrog, npmjs, github registry), verify the access credentials are set in the pipeline secrets (e.g., `.npmrc`).\n\n"
                "#### 2. Secret Configuration Failures\n"
                "- **Problem:** The build runs, but tests fail because of database/API connections or auth errors.\n"
                "- **Fix:** Ensure you've declared credentials as repository secrets and exposed them to your pipeline steps as environment variables.\n\n"
                "#### 3. Runner Out of Memory (OOM)\n"
                "- **Fix:** Large compile processes or test suites can exhaust host resources. Use cached build layers (e.g., `actions/cache`) to minimize CPU/RAM utilization."
            )

        # 4. Security
        elif "security" in q or "secret" in q or "vulnerability" in q or "audit" in q:
            return (
                "### 🛡️ DevOpsGPT Security Auditor (Local Fallback Mode)\n\n"
                "Here is your Security Hardening Checklist for containerized workloads:\n\n"
                "1. **Never commit raw secrets:** Scan your repositories using `gitleaks` or `trufflehog` to detect credentials before committing.\n"
                "2. **Container Privileges:** Do not run containers as `root`. Specify `USER appuser` in your Dockerfiles, and set `securityContext.runAsNonRoot: true` in your Kubernetes specs.\n"
                "3. **Read-Only Root Filesystem:** Set container filesystems to read-only where possible (`readOnlyRootFilesystem: true` in K8s) to prevent attackers from injecting malicious binaries.\n"
                "4. **Pin dependency tags:** Avoid using `:latest` tags. Use explicit version tags (e.g., `node:18-alpine` or base-image SHA hashes) to protect against breaking changes or upstream compromises."
            )

        # Default Response
        return (
            "### 🤖 DevOpsGPT Copilot (Local Fallback Mode)\n\n"
            f"Greetings! You asked: *\"{query}\"*\n\n"
            "Here is how I can assist you with your DevOps operations:\n\n"
            "- **Log Analysis:** Upload system/container log files, and I will highlight error lines, identify causes, and suggest immediate mitigations.\n"
            "- **Docker Monitoring:** Use the Monitoring tab to list, start, stop, or restart active local containers.\n"
            "- **Kubernetes Diagnostics:** Scan pods in your cluster to identify status issues (`CrashLoop`, `Pending`) and resolve namespace errors.\n"
            "- **Security Scans:** Use the Security tab to audit code repositories and check for exposed secrets, passwords, or privileged settings.\n\n"
            "*Type a specific query about Docker, Kubernetes, CI/CD pipelines, or Security to receive interactive troubleshooting assistance!*"
        )
