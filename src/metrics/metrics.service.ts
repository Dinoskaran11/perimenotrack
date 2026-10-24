import { Injectable } from '@nestjs/common';
import { collectDefaultMetrics, Registry, Counter, Histogram } from 'prom-client';

@Injectable()
export class MetricsService {
    private readonly registry: Registry;

    public readonly httpRequestsTotal: Counter<string>;
    public readonly httpRequestDuration: Histogram<string>;

    constructor() {
        this.registry = new Registry();
        this.registry.setDefaultLabels({ app: 'perimenotrack-backend' });

        // Collect Node.js process & event loop metrics automatically
        collectDefaultMetrics({ register: this.registry });

        // 1. Total Requests Counter (used for RPS & Error Rate)
        this.httpRequestsTotal = new Counter({
            name: 'http_requests_total',
            help: 'Total number of HTTP requests processed',
            labelNames: ['method', 'route', 'status_code'],
            registers: [this.registry],
        });

        // 2. Latency / Response Time Histogram
        this.httpRequestDuration = new Histogram({
            name: 'http_request_duration_seconds',
            help: 'HTTP request duration in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
            registers: [this.registry],
        });
    }

    public getMetrics(): Promise<string> {
        return this.registry.metrics();
    }

    public getContentType(): string {
        return this.registry.contentType;
    }
}
