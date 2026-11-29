import { Provider } from '@angular/core';
import { AlertPhoneGateway } from '../../contexts/iam/application/alert-phone-gateway';
import { HttpAlertPhoneGateway } from '../../contexts/iam/infrastructure/http-alert-phone-gateway';
import { MockAlertPhoneGateway } from '../../contexts/iam/infrastructure/mock-alert-phone-gateway';
import {
  BrowserPushNotifications,
  PushNotifications,
} from '../../contexts/iam/application/push-notifications';
import { FirebasePushNotifications } from '../../contexts/iam/infrastructure/firebase-push-notifications';
import { environment } from '../../../environments/environment';
import { BillingGateway, PaymentGateway } from '../../contexts/billing/application/billing-gateway';
import { SubscriptionChanges } from '../../contexts/billing/application/subscription-changes';
import { HttpBillingGateway } from '../../contexts/billing/infrastructure/http-billing-gateway';
import { HttpPaymentGateway } from '../../contexts/billing/infrastructure/http-payment-gateway';
import {
  MockBillingGateway,
  MockPaymentGateway,
} from '../../contexts/billing/infrastructure/mock-billing-gateway';
import { BuildingGateway } from '../../contexts/building-management/application/building-gateway';
import { HttpBuildingGateway } from '../../contexts/building-management/infrastructure/http-building-gateway';
import { MockBuildingGateway } from '../../contexts/building-management/infrastructure/mock-building-gateway';
import {
  MonitoringGateway,
  PendingMonitoringGateway,
} from '../../contexts/monitoring/application/monitoring-gateway';
import { MockMonitoringGateway } from '../../contexts/monitoring/infrastructure/mock-monitoring-gateway';
import { AlertGateway } from '../../contexts/notification/application/alert-gateway';
import { HttpAlertGateway } from '../../contexts/notification/infrastructure/http-alert-gateway';
import { MockAlertGateway } from '../../contexts/notification/infrastructure/mock-alert-gateway';
import { SeismicGateway } from '../../contexts/seismic/application/seismic-gateway';
import { HttpSeismicGateway } from '../../contexts/seismic/infrastructure/http-seismic-gateway';
import { MockSeismicGateway } from '../../contexts/seismic/infrastructure/mock-seismic-gateway';

import { SafetyGateway } from '../../contexts/safety/application/safety-gateway';
import {
  FileUpload,
  MaintenanceGateway,
} from '../../contexts/maintenance/application/maintenance-gateway';
import { PlatformGateway } from '../../contexts/platform-administration/application/platform-gateway';
import { HttpSafetyGateway } from '../../contexts/safety/infrastructure/http-safety-gateway';
import { MockSafetyGateway } from '../../contexts/safety/infrastructure/mock-safety-gateway';
import {
  HttpMaintenanceGateway,
  PendingFileUpload,
} from '../../contexts/maintenance/infrastructure/http-maintenance-gateway';
import {
  MockMaintenanceGateway,
  MockFileUpload,
} from '../../contexts/maintenance/infrastructure/mock-maintenance-gateway';
import { PendingPlatformGateway } from '../../contexts/platform-administration/infrastructure/pending-platform-gateway';
import { MockPlatformGateway } from '../../contexts/platform-administration/infrastructure/mock-platform-gateway';

export const operationalProviders: Provider[] = [
  {
    provide: AlertPhoneGateway,
    useExisting: environment.useMocks ? MockAlertPhoneGateway : HttpAlertPhoneGateway,
  },
  ...(environment.useMocks
    ? [{ provide: SubscriptionChanges, useExisting: MockBillingGateway }]
    : []),
  {
    provide: PushNotifications,
    useExisting: environment.useMocks ? BrowserPushNotifications : FirebasePushNotifications,
  },
  {
    provide: SafetyGateway,
    useExisting: environment.useMocks ? MockSafetyGateway : HttpSafetyGateway,
  },
  {
    provide: MaintenanceGateway,
    useExisting: environment.useMocks ? MockMaintenanceGateway : HttpMaintenanceGateway,
  },
  { provide: FileUpload, useExisting: environment.useMocks ? MockFileUpload : PendingFileUpload },
  {
    provide: PlatformGateway,
    useExisting: environment.useMocks ? MockPlatformGateway : PendingPlatformGateway,
  },
  {
    provide: BuildingGateway,
    useExisting: environment.useMocks ? MockBuildingGateway : HttpBuildingGateway,
  },
  {
    provide: AlertGateway,
    useExisting: environment.useMocks ? MockAlertGateway : HttpAlertGateway,
  },
  {
    provide: BillingGateway,
    useExisting: environment.useMocks ? MockBillingGateway : HttpBillingGateway,
  },
  {
    provide: PaymentGateway,
    useExisting: environment.useMocks ? MockPaymentGateway : HttpPaymentGateway,
  },
  {
    provide: MonitoringGateway,
    useExisting: environment.useMocks ? MockMonitoringGateway : PendingMonitoringGateway,
  },
  {
    provide: SeismicGateway,
    useExisting: environment.useMocks ? MockSeismicGateway : HttpSeismicGateway,
  },
];
