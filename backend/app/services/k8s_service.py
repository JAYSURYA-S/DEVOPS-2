from typing import List, Dict, Any
from sqlalchemy.orm import Session
from .. import models

class K8sService:
    @staticmethod
    def get_pods(db: Session) -> List[models.K8sPodStatus]:
        pods = db.query(models.K8sPodStatus).all()
        if not pods:
            # Seed default Kubernetes pods
            default_pods = [
                {
                    "pod_name": "nginx-ingress-controller-6dff5c9",
                    "namespace": "kube-system",
                    "status": "Running",
                    "restarts": 0,
                    "node": "k8s-node-master",
                    "cpu": 25,
                    "memory": 128
                },
                {
                    "pod_name": "auth-microservice-789fcf4b-a1bc2",
                    "namespace": "default",
                    "status": "Running",
                    "restarts": 1,
                    "node": "k8s-node-worker-1",
                    "cpu": 80,
                    "memory": 256
                },
                {
                    "pod_name": "payment-processor-54fc74bc-d8f99",
                    "namespace": "default",
                    "status": "CrashLoopBackOff",
                    "restarts": 18,
                    "node": "k8s-node-worker-2",
                    "cpu": 0,
                    "memory": 0
                },
                {
                    "pod_name": "image-compressor-64bfcb7b-7x8c9",
                    "namespace": "default",
                    "status": "ImagePullBackOff",
                    "restarts": 0,
                    "node": "k8s-node-worker-1",
                    "cpu": 0,
                    "memory": 0
                },
                {
                    "pod_name": "postgres-database-0",
                    "namespace": "database",
                    "status": "Running",
                    "restarts": 0,
                    "node": "k8s-node-worker-2",
                    "cpu": 150,
                    "memory": 512
                },
                {
                    "pod_name": "redis-sentinel-7bcf9df-2x9b1",
                    "namespace": "database",
                    "status": "Pending",
                    "restarts": 0,
                    "node": "k8s-node-worker-2",
                    "cpu": 0,
                    "memory": 0
                }
            ]
            for p in default_pods:
                db_p = models.K8sPodStatus(**p)
                db.add(db_p)
            db.commit()
            pods = db.query(models.K8sPodStatus).all()
        return pods

    @staticmethod
    def get_diagnostics(pod_name: str, status: str) -> Dict[str, Any]:
        status_upper = status.upper()
        if "CRASH" in status_upper:
            return {
                "issue": "CrashLoopBackOff / OOMKilled",
                "reason": "The application process inside the container started, but crashed repeatedly. This is often caused by an unhandled startup exception, missing database connections, or hitting memory resource limits (OOM).",
                "commands": [
                    f"kubectl logs {pod_name} --previous --namespace default",
                    f"kubectl describe pod {pod_name} --namespace default"
                ],
                "steps": [
                    "Check the exit code of the container in the 'kubectl describe' output (Exit Code 137 implies OOMKilled; Exit Code 1 implies application runtime crash).",
                    "Inspect environment variable mappings to ensure correct database connection strings are injected.",
                    "Verify the pod resource limits inside the deployment manifest; increase container limit RAM if necessary."
                ]
            }
        elif "IMAGE" in status_upper:
            return {
                "issue": "ImagePullBackOff / ErrImagePull",
                "reason": "The Kubernetes kubelet was unable to retrieve the container image from the registry. This could be due to a misspelled image name/tag, network issues to the remote registry, or missing secret tokens for private registries.",
                "commands": [
                    f"kubectl describe pod {pod_name} --namespace default"
                ],
                "steps": [
                    "Verify the image name and tag in your pod specification file (e.g. billing-service:v2.1).",
                    "Ensure you have run 'docker login' and created a corresponding Kubernetes Registry Secret.",
                    "Add the secret reference to the deployment spec under 'imagePullSecrets'."
                ]
            }
        elif "PENDING" in status_upper:
            return {
                "issue": "Pending / Insufficient Resources",
                "reason": "The Scheduler was unable to assign this pod to any node because no nodes met the CPU/RAM requests or tolerations configured in the pod template.",
                "commands": [
                    f"kubectl describe pod {pod_name} --namespace default"
                ],
                "steps": [
                    "Inspect the 'Events' section of the 'kubectl describe' command to see the scheduler decision log.",
                    "Check cluster resource allocation: 'kubectl top nodes' to verify node load.",
                    "Consider scaling down requested CPU/RAM resources or adding new nodes to the cluster."
                ]
            }
        else:
            return {
                "issue": "Healthy Pod",
                "reason": "No anomalies found. The pod is in the Running state and responding to traffic checks.",
                "commands": [
                    f"kubectl top pod {pod_name} --namespace default"
                ],
                "steps": [
                    "No immediate troubleshooting required. System health is normal."
                ]
            }
        
    @staticmethod
    def fix_pod(db: Session, pod_name: str) -> Dict[str, Any]:
        pod = db.query(models.K8sPodStatus).filter(models.K8sPodStatus.pod_name == pod_name).first()
        if not pod:
            return {"success": False, "message": "Pod not found."}
        
        # Simulating fixing the issues
        pod.status = "Running"
        pod.restarts = 0
        pod.cpu = 40
        pod.memory = 120
        db.commit()
        db.refresh(pod)
        return {
            "success": True,
            "message": f"Successfully fixed pod {pod_name} (configuration reloaded).",
            "pod": {
                "pod_name": pod.pod_name,
                "status": pod.status,
                "restarts": pod.restarts
            }
        }
