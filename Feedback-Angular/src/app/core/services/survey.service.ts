import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  Survey, SurveyListItem, CreateSurveyRequest, UpdateSurveyRequest,
  PaginatedResult, PublicSurvey, ApiResponse
} from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SurveyService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/survey`;

  // GET /api/survey?pageNumber=&pageSize= → { success, data: PaginatedResult<SurveyListDto> }
  getAll(pageNumber = 1, pageSize = 10): Observable<PaginatedResult<SurveyListItem>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);
    return this.http.get<ApiResponse<PaginatedResult<SurveyListItem>>>(this.base, { params })
      .pipe(map(r => r.data));
  }

  // GET /api/survey/{id} → { success, data: SurveyResponseDto }
  getById(id: number): Observable<Survey> {
    return this.http.get<ApiResponse<Survey>>(`${this.base}/${id}`)
      .pipe(map(r => r.data));
  }

  // POST /api/survey → { success, data: SurveyResponseDto }
  create(req: CreateSurveyRequest): Observable<Survey> {
    return this.http.post<ApiResponse<Survey>>(this.base, req)
      .pipe(map(r => r.data));
  }

  // PUT /api/survey/{id} → { success, data: SurveyResponseDto }
  update(id: number, req: UpdateSurveyRequest): Observable<Survey> {
    return this.http.put<ApiResponse<Survey>>(`${this.base}/${id}`, req)
      .pipe(map(r => r.data));
  }

  // DELETE /api/survey/{id} → { success, message }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // PATCH /api/survey/{id}/publish → { success, data: SurveyResponseDto }
  publish(id: number): Observable<Survey> {
    return this.http.patch<ApiResponse<Survey>>(`${this.base}/${id}/publish`, {})
      .pipe(map(r => r.data));
  }

  // PATCH /api/survey/{id}/unpublish
  unpublish(id: number): Observable<Survey> {
    return this.http.patch<ApiResponse<Survey>>(`${this.base}/${id}/unpublish`, {})
      .pipe(map(r => r.data));
  }

  // PATCH /api/survey/{id}/close
  close(id: number): Observable<Survey> {
    return this.http.patch<ApiResponse<Survey>>(`${this.base}/${id}/close`, {})
      .pipe(map(r => r.data));
  }

  // POST /api/survey/{sourceId}/clone-questions/{targetId}
  cloneQuestions(sourceId: number, targetId: number): Observable<void> {
    return this.http.post<void>(`${this.base}/${sourceId}/clone-questions/${targetId}`, {});
  }

  // GET /survey/{publicToken}  ← NOTE: PublicSurveyController has NO /api prefix
  // Route is [Route("survey")] not [Route("api/survey")]
  getPublic(publicToken: string): Observable<PublicSurvey> {
    const baseUrl = environment.apiUrl.replace('/api', '');
    return this.http.get<ApiResponse<PublicSurvey>>(`${baseUrl}/survey/${publicToken}`)
      .pipe(map(r => r.data));
  }
}
