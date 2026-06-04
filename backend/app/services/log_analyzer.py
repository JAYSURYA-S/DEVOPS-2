import re
from typing import List, Dict, Any

class LogAnalyzer:
    # Patterns for categorization
    PATTERNS = {
        "OutOfMemory": {
            "regex": r"(Out\s*of\s*Memory|OOMKilled|exit\s*code\s*137|OutOfMemoryException|JVM\s*Garbage\s*Collector|heap\s*space)",
            "severity": "Critical",
            "type": "Memory Issue",
            "suggestion": "Increase the memory limit in your Docker container or Kubernetes pod spec. Check for memory leaks in your application."
        },
        "Crash": {
            "regex": r"(panic:|SIGSEGV|Segmentation fault|exit\s*code\s*139|fatal\s*error:|CrashLoopBackOff|Process\s*terminated|Core\s*dumped)",
            "severity": "High",
            "type": "Container Crash",
            "suggestion": "Inspect core dumps or application runtime logs. This usually indicates a null-pointer dereference or unhandled exception in binary execution."
        },
        "Timeout": {
            "regex": r"(timeout|timed\s*out|DeadlineExceeded|connection\s*timeout|request\s*timeout|gateway\s*timeout|504\s*Gateway)",
            "severity": "Medium",
            "type": "Timeout Error",
            "suggestion": "Check the health of upstream databases or APIs. Consider increasing timeouts, adding retry mechanisms, or scaling service replicas."
        },
        "Authentication": {
            "regex": r"(unauthorized|401\s*Unauthorized|403\s*Forbidden|AccessDenied|login\s*failed|invalid\s*token|bad\s*credentials|permission\s*denied)",
            "severity": "High",
            "type": "Authentication Failure",
            "suggestion": "Verify configuration secrets, env variables, or expiration of tokens/passwords. Ensure the service account has the correct permissions."
        },
        "ConnectionRefused": {
            "regex": r"(Connection\s*refused|Failed\s*to\s*connect|connection\s*reset|ECONNREFUSED|host\s*unreachable)",
            "severity": "High",
            "type": "Network Issue",
            "suggestion": "Verify target service is running on the expected port. Ensure security groups, firewalls, or Kubernetes network policies allow the traffic."
        }
    }

    @staticmethod
    def analyze(log_content: str) -> Dict[str, Any]:
        lines = log_content.splitlines()
        detected_issues = []
        highest_severity = "Low"
        severity_values = {"Low": 1, "Medium": 2, "High": 3, "Critical": 4}
        
        issue_counts = {
            "Memory Issue": 0,
            "Container Crash": 0,
            "Timeout Error": 0,
            "Authentication Failure": 0,
            "Network Issue": 0,
            "Unknown Error": 0
        }

        for idx, line in enumerate(lines, 1):
            matched = False
            for issue_name, info in LogAnalyzer.PATTERNS.items():
                if re.search(info["regex"], line, re.IGNORECASE):
                    # Record the issue
                    detected_issues.append({
                        "line": idx,
                        "content": line.strip()[:150], # Limit display size
                        "issue_type": info["type"],
                        "severity": info["severity"],
                        "suggestion": info["suggestion"]
                    })
                    issue_counts[info["type"]] += 1
                    
                    # Update highest severity
                    if severity_values[info["severity"]] > severity_values[highest_severity]:
                        highest_severity = info["severity"]
                    matched = True
                    break # Match first category per line

            # Check general errors if no specific pattern matches
            if not matched and re.search(r"\b(error|failed|exception|critical|fatal)\b", line, re.IGNORECASE):
                # Classify as a general high-severity or medium-severity warning
                detected_issues.append({
                    "line": idx,
                    "content": line.strip()[:150],
                    "issue_type": "Unknown Error",
                    "severity": "Medium",
                    "suggestion": "Examine context logs around this line to isolate the stack trace or execution failure."
                })
                issue_counts["Unknown Error"] += 1
                if severity_values["Medium"] > severity_values[highest_severity]:
                    highest_severity = "Medium"

        # Generate summary message
        if not detected_issues:
            summary = "No critical DevOps errors or crashes were detected in the log file."
        else:
            summary = (
                f"Detected {len(detected_issues)} issues: "
                + ", ".join([f"{k} ({v})" for k, v in issue_counts.items() if v > 0])
                + f". Recommended highest alert level: {highest_severity}."
            )

        return {
            "summary": summary,
            "severity": highest_severity,
            "detected_issues": detected_issues
        }
