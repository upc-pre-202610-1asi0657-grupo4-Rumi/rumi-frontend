import { DamageReport, Inspection } from '../domain/maintenance';

type InspectionDto = Omit<Inspection, 'findings'> & {
  findings?: Readonly<NonNullable<Inspection['findings']>>;
};

export interface DamageBoardDto {
  zones: readonly { groups: readonly { reports: readonly DamageReport[] }[] }[];
}

export function assembleInspection(dto: InspectionDto): Inspection {
  const { id, buildingId, engineerName, scheduledDate, status, highestSeverity, findings } = dto;
  return {
    id,
    buildingId,
    engineerName,
    scheduledDate,
    status,
    highestSeverity,
    findings: findings?.map(({ id, notes, severity, recordedAt }) => ({
      id,
      notes,
      severity,
      recordedAt,
    })),
  };
}

export function assembleReport(dto: DamageReport): DamageReport {
  const {
    id,
    buildingId,
    description,
    zone,
    photoUrl,
    photoTakenAt,
    severity,
    status,
    reportedAt,
  } = dto;
  return {
    id,
    buildingId,
    description,
    zone,
    photoUrl,
    photoTakenAt,
    severity,
    status,
    reportedAt,
  };
}

export function assembleDamageBoard(dto: DamageBoardDto): DamageReport[] {
  return dto.zones.flatMap((zone) =>
    zone.groups.flatMap((group) => group.reports.map(assembleReport)),
  );
}
