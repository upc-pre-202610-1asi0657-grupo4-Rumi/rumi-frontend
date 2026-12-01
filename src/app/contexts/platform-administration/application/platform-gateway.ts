import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AuditFilters,
  AuditPage,
  PlatformBuilding,
  PlatformCommand,
  PlatformSection,
  PlatformSnapshot,
  PlatformUser,
  SmsCampaign,
  SmsPreview,
  SmsTemplateRequest,
  PlatformSummary,
  UserDirectoryQuery,
  UserDirectoryPage,
  WriteAuthorization,
} from '../domain/platform';

export interface PlatformIamGateway extends Pick<
  PlatformGateway,
  'user' | 'audit' | 'execute' | 'previewSms'
> {
  directory(query: UserDirectoryQuery): Observable<UserDirectoryPage>;
  usersSummary(): Observable<PlatformSummary['users']>;
  supportAccounts(): Observable<PlatformUser[]>;
}

export const platformIam = new InjectionToken<PlatformIamGateway>('Platform IAM');

export abstract class PlatformGateway {
  abstract readonly demo: boolean;
  abstract snapshot(section: PlatformSection): Observable<PlatformSnapshot>;
  abstract user(id: string): Observable<PlatformUser>;
  abstract building(id: string): Observable<PlatformBuilding>;
  abstract audit(filters: AuditFilters): Observable<AuditPage>;
  abstract previewSms(request: SmsTemplateRequest): Observable<SmsPreview>;
  abstract execute(
    command: PlatformCommand,
    authorization: WriteAuthorization,
  ): Observable<void | SmsCampaign>;
}
