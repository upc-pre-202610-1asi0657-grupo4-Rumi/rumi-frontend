export type InspectionStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type ReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH';
export type ReportStatus = 'REPORTED' | 'UNDER_REVIEW' | 'RESOLVED';

export interface Inspection {
  id: string;
  buildingId: string;
  engineerName: string;
  scheduledDate: string;
  status: InspectionStatus;
  highestSeverity?: ReportSeverity | null;
  findings?: { id: string; notes: string; severity: ReportSeverity; recordedAt: string }[];
}
export interface DamageInput {
  buildingId: string;
  description: string;
  zone: string;
  photoUrl: string;
  photoTakenAt: string;
}
export interface DamageReport extends Omit<DamageInput, 'photoTakenAt'> {
  photoTakenAt: string | null;
  id: string;
  severity: ReportSeverity | null;
  status: ReportStatus;
  reportedAt: string;
}
export interface InspectionInput {
  buildingId: string;
  engineerName: string;
  scheduledDate: string;
}
