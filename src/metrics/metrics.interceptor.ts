import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
    constructor(private readonly metricsService: MetricsService) { }

    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const http = context.switchToHttp();
        const req = http.getRequest();
        const res = http.getResponse();

        const start = process.hrtime();
        const route = req.route?.path || req.url;
        const method = req.method;

        return next.handle().pipe(
            tap({
                next: () => {
                    const duration = this.getDurationInSeconds(start);
                    const statusCode = res.statusCode.toString();
                    this.record(method, route, statusCode, duration);
                },
                error: (err) => {
                    const duration = this.getDurationInSeconds(start);
                    const statusCode = (err.status || 500).toString();
                    this.record(method, route, statusCode, duration);
                },
            }),
        );
    }

    private record(method: string, route: string, statusCode: string, duration: number) {
        this.metricsService.httpRequestsTotal.inc({ method, route, status_code: statusCode });
        this.metricsService.httpRequestDuration.observe({ method, route, status_code: statusCode }, duration);
    }

    private getDurationInSeconds(start: [number, number]): number {
        const diff = process.hrtime(start);
        return diff[0] + diff[1] / 1e9;
    }
}
