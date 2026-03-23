import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SurveyAnalytics, ApiResponse } from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);

  // GET /api/surveys/{surveyId}/analytics → { success, data: SurveyAnalyticsDto }
  get(surveyId: number): Observable<SurveyAnalytics> {
    return this.http.get<ApiResponse<SurveyAnalytics>>(
      `${environment.apiUrl}/surveys/${surveyId}/analytics`
    ).pipe(map(r => r.data));
  }

  // GET /api/surveys/{surveyId}/export/csv → raw file bytes
  exportCsv(surveyId: number): Observable<Blob> {
    return this.http.get(
      `${environment.apiUrl}/surveys/${surveyId}/export/csv`,
      { responseType: 'blob' }
    );
  }

  // GET /api/surveys/{surveyId}/export/excel → raw file bytes
  exportExcel(surveyId: number): Observable<Blob> {
    return this.http.get(
      `${environment.apiUrl}/surveys/${surveyId}/export/excel`,
      { responseType: 'blob' }
    );
  }
}
