import { PlatformSnapshot, PlatformSummary } from './platform';

export function limaMonth(date: Date): string {
  return new Date(date.valueOf() - 18_000_000).toISOString().slice(0, 7);
}

export function platformSummary(snapshot: PlatformSnapshot, now = new Date()): PlatformSummary {
  const users = snapshot.users.filter((user) => user.status !== 'ANONYMIZED');
  const byRole: PlatformSummary['users']['byRole'] = {};
  const byStatus: PlatformSummary['users']['byStatus'] = {};
  for (const user of users) {
    byRole[user.role] = (byRole[user.role] ?? 0) + 1;
    byStatus[user.status] = (byStatus[user.status] ?? 0) + 1;
  }
  const month = new Date(limaMonth(now) + '-01T00:00:00Z');
  const signupsByMonth = Array.from({ length: 12 }, (_, index) => {
    const key = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 11 + index, 1))
      .toISOString()
      .slice(0, 7);
    return {
      month: key,
      count: snapshot.users.filter((user) => limaMonth(new Date(user.createdAt)) === key).length,
    };
  });
  const active = snapshot.subscriptions.filter((entry) => entry.status === 'ACTIVE');
  return {
    users: { total: users.length, byRole, byStatus, signupsByMonth },
    buildings: { total: snapshot.buildings.length },
    subscriptions: {
      active: active.length,
      expiring: active.filter(({ expiresAt }) => {
        const expiry = Date.parse(expiresAt ?? '');
        return expiry > now.valueOf() && expiry <= now.valueOf() + 30 * 86_400_000;
      }).length,
      pending: snapshot.subscriptions.filter((entry) => entry.status === 'PENDING_PAYMENT').length,
      revenueThisMonth: snapshot.revenue
        .filter(({ paidAt }) => limaMonth(new Date(paidAt)) === limaMonth(now))
        .reduce((total, payment) => total + payment.amount, 0),
    },
  };
}
