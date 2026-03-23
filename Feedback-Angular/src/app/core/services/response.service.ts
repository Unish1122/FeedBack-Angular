import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  SubmitResponseRequest, SurveyResponseRecord,
  PaginatedResult, ApiResponse
} from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ResponseService {
  private readonly http = inject(HttpClient);

  // POST /api/surveys/{publicToken}/responses → { success, data: ResponseListDto }
  // publicToken here is the Guid string used as the route param
  submit(publicToken: string, req: SubmitResponseRequest): Observable<SurveyResponseRecord> {
    return this.http.post<ApiResponse<SurveyResponseRecord>>(
      `${environment.apiUrl}/surveys/${publicToken}/responses`, req
    ).pipe(map(r => r.data));
  }

  // GET /api/surveys/{surveyId}/responses?pageNumber=&pageSize= → { success, data: PaginatedResult<ResponseListDto> }
  getAll(surveyId: number, pageNumber = 1, pageSize = 20): Observable<PaginatedResult<SurveyResponseRecord>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber)
      .set('pageSize', pageSize);
    return this.http.get<ApiResponse<PaginatedResult<SurveyResponseRecord>>>(
      `${environment.apiUrl}/surveys/${surveyId}/responses`, { params }
    ).pipe(map(r => r.data));
  }
}
