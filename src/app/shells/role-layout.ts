import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, map } from 'rxjs';
import { AuthFacade } from '../contexts/iam/application/auth-facade';
import { isPlatformRole, Role, roleHome } from '../contexts/iam/domain/auth';
import { DemoAccess } from '../core/auth/demo-access';
import { LanguageSwitch } from '../shared/presentation/language-switch';
import { roleNavigation } from './role-navigation';

@Component({
  selector: 'rumi-role-layout',
  imports: [
    LanguageSwitch,
    RouterLink,
    RouterOutlet,
    RouterLinkActive,
    TranslatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatMenuModule,
    MatSelectModule,
    MatSidenavModule,
  ],
  templateUrl: './role-layout.html',
  styleUrl: './role-layout.scss',
})
export class RoleLayout {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthFacade);
  private readonly demos = inject(DemoAccess, { optional: true });
  private readonly breakpoints = inject(BreakpointObserver);

  protected readonly role = this.route.snapshot.data['role'] as Role;
  protected readonly registerBuildingOption = 'register-building';
  protected readonly administrator = this.role === 'ADMINISTRATOR';
  protected readonly platform = isPlatformRole(this.role);
  protected readonly home = roleHome[this.role];
  protected readonly session = this.auth.session;
  protected readonly compact = signal(false);
  protected readonly drawerOpen = signal(false);
  protected readonly mobile = toSignal(
    this.breakpoints.observe('(max-width: 51.99rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(max-width: 51.99rem)') },
  );
  protected readonly buildingIds = computed(() =>
    this.platform ? [] : (this.session()?.buildingIds ?? []),
  );
  protected readonly selected = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.selectedBuilding()),
    ),
    { initialValue: null },
  );

  protected readonly navigation = computed(() => roleNavigation(this.role, this.selected()));

  protected toggleMenu(): void {
    this.drawerOpen.update((visible) => !visible);
  }

  protected toggleSidebar(): void {
    this.compact.update((compact) => !compact);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  protected chooseBuilding(id: string): void {
    if (this.administrator && id === this.registerBuildingOption) {
      void this.router.navigate(['/building', 'new']);
      return;
    }
    if (this.buildingIds().includes(id)) void this.router.navigate([this.home, id]);
  }

  protected nameFor(id: string): string | undefined {
    return this.demos?.buildingName(id);
  }

  protected signOut(): void {
    this.auth.signOut();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private selectedBuilding(): string | null {
    return this.route.firstChild?.snapshot?.paramMap.get('buildingId') ?? null;
  }
}
