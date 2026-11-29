import { Provider } from '@angular/core';
import { AlertPhoneGateway } from '../../contexts/iam/application/alert-phone-gateway';
import { HttpAlertPhoneGateway } from '../../contexts/iam/infrastructure/http-alert-phone-gateway';
import { PushNotifications } from '../../contexts/iam/application/push-notifications';
import { FirebasePushNotifications } from '../../contexts/iam/infrastructure/firebase-push-notifications';
import { BillingGateway, PaymentGateway } from '../../contexts/billing/application/billing-gateway';
import { HttpBillingGateway } from '../../contexts/billing/infrastructure/http-billing-gateway';
import { HttpPaymentGateway } from '../../contexts/billing/infrastructure/http-payment-gateway';
import { BuildingGateway } from '../../contexts/building-management/application/building-gateway';
import { HttpBuildingGateway } from '../../contexts/building-management/infrastructure/http-building-gateway';
import {
  MonitoringGateway,
  PendingMonitoringGateway,
} from '../../contexts/monitoring/application/monitoring-gateway';
import { AlertGateway } from '../../contexts/notification/application/alert-gateway';
import { HttpAlertGateway } from '../../contexts/notification/infrastructure/http-alert-gateway';
import { SeismicGateway } from '../../contexts/seismic/application/seismic-gateway';
import { HttpSeismicGateway } from '../../contexts/seismic/infrastructure/http-seismic-gateway';

import { SafetyGateway } from '../../contexts/safety/application/safety-gateway';
import {
  FileUpload,
  MaintenanceGateway,
} from '../../contexts/maintenance/application/maintenance-gateway';
import { PlatformGateway } from '../../contexts/platform-administration/application/platform-gateway';
import { HttpSafetyGateway } from '../../contexts/safety/infrastructure/http-safety-gateway';
import {
  HttpMaintenanceGateway,
  PendingFileUpload,
} from '../../contexts/maintenance/infrastructure/http-maintenance-gateway';
import { PendingPlatformGateway } from '../../contexts/platform-administration/infrastructure/pending-platform-gateway';

export const operationalProviders: Provider[] = [
  { provide: AlertPhoneGateway, useExisting: HttpAlertPhoneGateway },
  { provide: PushNotifications, useExisting: FirebasePushNotifications },
  { provide: SafetyGateway, useExisting: HttpSafetyGateway },
  { provide: MaintenanceGateway, useExisting: HttpMaintenanceGateway },
  { provide: FileUpload, useExisting: PendingFileUpload },
  { provide: PlatformGateway, useExisting: PendingPlatformGateway },
  { provide: BuildingGateway, useExisting: HttpBuildingGateway },
  { provide: AlertGateway, useExisting: HttpAlertGateway },
  { provide: BillingGateway, useExisting: HttpBillingGateway },
  { provide: PaymentGateway, useExisting: HttpPaymentGateway },
  { provide: MonitoringGateway, useExisting: PendingMonitoringGateway },
  { provide: SeismicGateway, useExisting: HttpSeismicGateway },
];
