import { Credentials } from '../../contexts/iam/domain/auth';

export interface DemoAccountOption {
  id: string;
  label: string;
}

export interface DemoLoginOption extends DemoAccountOption {
  email: string;
}

export abstract class DemoAccess {
  abstract readonly options: readonly DemoAccountOption[];
  abstract credentials(id: string): Credentials | undefined;
  abstract buildingName(id: string): string | undefined;
}
