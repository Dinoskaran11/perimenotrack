<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

### Run with Docker

```bash
# Start full stack (backend + PostgreSQL database) with Docker Compose
$ docker compose up --build -d

# Build multi-stage backend container image only
$ docker build -t perimenotrack-backend .
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

### Kubernetes & Helm Production Architecture

The backend includes a production-grade Helm chart located in `helm/perimenotrack/` designed for high availability, zero-downtime deployments, and automatic horizontal scaling.

```
                      [ User / Flutter App ]
                                |
                   (Host: api.perimenotrack.local)
                                |
                    [ Ingress Controller (Nginx) ]
                                |
                       [ ClusterIP Service ] (Port 80 -> 3000)
                                |
             +------------------+------------------+
             |                                     |
     [ Pod 1 (Replica) ]                   [ Pod 2 (Replica) ]
     - Non-root user: 1001                 - Non-root user: 1001
     - Probes: Liveness & Readiness        - Probes: Liveness & Readiness
     - Env: ConfigMap + Secret             - Env: ConfigMap + Secret
             ^                                     ^
             +==================+==================+
                                |
                     [ HPA Controller ]
             (Scales 2 to 10 based on 70% CPU)
```

#### Manifests Included

| Resource | Purpose | Manifest |
| :--- | :--- | :--- |
| **Deployment** | Manages application pods, rolling updates (`maxSurge: 1`, `maxUnavailable: 0`), non-root security context (`uid: 1001`), resource requests & limits, and probes. | `templates/deployment.yaml` |
| **Service** | `ClusterIP` exposing container port `3000` internally as port `80`. | `templates/service.yaml` |
| **Ingress** | NGINX ingress routing `api.perimenotrack.local` to the backend service. | `templates/ingress.yaml` |
| **ConfigMap** | Non-sensitive runtime variables (`PORT`, `NODE_ENV`, `RUN_PRISMA_DB_PUSH`). | `templates/configmap.yaml` |
| **Secret** | Sensitive credentials (`DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`). | `templates/secret.yaml` |
| **HPA** | Horizontal Pod Autoscaler dynamically scaling replicas from 2 to 10 at 70% average CPU utilization. | `templates/hpa.yaml` |
| **Health Probes** | HTTP Liveness & Readiness probes to ensure zero-downtime restarts. | Built into `deployment.yaml` |

---

### Step-by-Step Deployment Guide (Minikube / WSL / K8s)

#### 1. Cluster Prerequisites (Minikube)
Start Minikube and enable the Ingress and Metrics-Server addons (required for HPA):
```bash
minikube start --cpus=4 --memory=4096 --driver=docker
minikube addons enable ingress
minikube addons enable metrics-server
```

#### 2. Build Container Image into Minikube's Docker Daemon
Point your terminal to Minikube's Docker daemon so images are cached locally without needing a remote registry push:
```bash
# In WSL / Linux
eval $(minikube -p minikube docker-env)

# Build image
docker build -t perimenotrack-backend:1.0.0 .
```

#### 3. Setup PostgreSQL in Kubernetes
Create the namespace and run the in-cluster PostgreSQL instance:
```bash
kubectl create namespace perimenotrack

kubectl run postgres --image=postgres:16-alpine -n perimenotrack \
  --env="POSTGRES_USER=postgres" \
  --env="POSTGRES_PASSWORD=postgrespassword" \
  --env="POSTGRES_DB=perimenotrack" \
  --port=5432 \
  --expose
```

#### 4. Lint and Validate the Helm Chart
```bash
# Lint chart syntax
helm lint helm/perimenotrack

# Dry-run template rendering
helm template perimeno-release helm/perimenotrack --namespace perimenotrack
```

#### 5. Deploy with Helm
```bash
helm upgrade --install perimeno-release helm/perimenotrack \
  --namespace perimenotrack \
  --create-namespace
```

#### 6. Verify Pods, Probes & HPA
```bash
# Watch pods transition to 1/1 Running
kubectl get pods -n perimenotrack -w

# Inspect probe statuses and container events
kubectl describe deployment perimeno-release-perimenotrack -n perimenotrack

# Monitor CPU metrics and HPA status
kubectl get hpa -n perimenotrack -w
```

#### 7. Local Ingress DNS Resolution
If using Minikube on Windows / WSL, open a separate terminal to tunnel traffic:
```bash
minikube tunnel
```

Add the host mapping to `/etc/hosts` (WSL) and `C:\Windows\System32\drivers\etc\hosts` (Windows):
```text
127.0.0.1  api.perimenotrack.local
```

Test access:
```bash
curl http://api.perimenotrack.local/
```

#### 8. Verify Auto-Scaling (HPA Under Load)
Simulate CPU load using a temporary busybox pod to watch HPA scale pods up to max replicas:
```bash
kubectl run load-generator --rm -i --tty --image=busybox -n perimenotrack -- /bin/sh -c \
  "while true; do wget -q -O- http://perimeno-release-perimenotrack; done"
```

In another terminal, watch pods scale:
```bash
kubectl get hpa -n perimenotrack -w
kubectl get pods -n perimenotrack -w
```

---

## Monitoring & Observability (Prometheus + Grafana)

The backend is instrumented with custom Prometheus metrics and monitored via `kube-prometheus-stack` with automated alerting and a dedicated Grafana dashboard.

```
  [ NestJS API Pods ]
          │
          ├─► MetricsInterceptor records:
          │     - http_requests_total (Counter)
          │     - http_request_duration_seconds (Histogram)
          │
          └─► Exposes: GET /metrics
                  ▲
                  │ (Scraped every 15s via ServiceMonitor)
     [ Prometheus Operator / ServiceMonitor ]
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
 [ Grafana Dashboard ]  [ PrometheusRule Alert ]
 (Latency, RPS, Errors)  (Fires when 5xx Error Rate > 5%)
```

### Metrics Collected

| Metric | Type | Labels | Description |
| :--- | :--- | :--- | :--- |
| `http_requests_total` | Counter | `method`, `route`, `status_code` | Total HTTP requests handled; used to derive RPS and Error Rate. |
| `http_request_duration_seconds` | Histogram | `method`, `route`, `status_code` | Latency distribution with buckets from `0.01s` to `10s`. |
| `nodejs_*` / `process_*` | Gauges/Counters | system labels | Memory RSS, heap usage, event loop lag, and CPU usage. |

---

### Step-by-Step Monitoring Deployment Guide

#### 1. Install `kube-prometheus-stack`
In WSL:
```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

helm upgrade --install kube-prom-stack prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false \
  --set grafana.adminPassword="admin"
```

#### 2. Deploy/Upgrade Backend with Metrics & Alerts
```bash
# 1. Point Docker to Minikube & rebuild image
eval $(minikube -p minikube docker-env)
docker build -t perimenotrack-backend:1.0.0 .

# 2. Upgrade release with ServiceMonitor & PrometheusRule
helm upgrade --install perimeno-release helm/perimenotrack -n perimenotrack
```

#### 3. Access Grafana
Port-forward the Grafana service to your local machine:
```bash
kubectl port-forward svc/kube-prom-stack-grafana 3001:80 -n monitoring
```
- Open: `http://localhost:3001`
- **Username:** `admin`
- **Password:** `admin`

#### 4. Import the Pre-Built Dashboard
1. Go to **Dashboards** -> **New** -> **Import**.
2. Upload the JSON file located at:
   `helm/perimenotrack/dashboards/grafana-dashboard.json`
3. Select the `Prometheus` data source and click **Import**.

#### 5. Verify the 5% Error Rate Alert
A `PrometheusRule` (`HighErrorRate`) is active:
- **Expression:** `(sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))) * 100 > 5`
- **Duration:** `1m`
- **Severity:** `critical`

To test the alert:
```bash
# Generate error traffic to trigger >5% error rate
while true; do curl -s http://api.perimenotrack.local/non-existent-endpoint > /dev/null; sleep 0.05; done
```
In Grafana or Prometheus Alertmanager (`http://localhost:9090/alerts`), verify `HighErrorRate` transitions from `Pending` to `Firing`.

#### 6. Dashboard Preview
Place your captured screenshot at `docs/images/grafana-dashboard.png`:

![Grafana Monitoring Dashboard](docs/images/grafana-dashboard.png)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
