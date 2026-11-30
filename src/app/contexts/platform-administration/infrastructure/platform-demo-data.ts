import { AuditEntry, PlatformBuilding, PlatformSnapshot, PlatformUser } from '../domain/platform';

const buildings: PlatformBuilding[] = [
  {
    id: 'miraflores',
    name: 'Torre Miraflores',
    address: 'Av. La Paz 620, Miraflores',
    administratorId: 'user-1',
    sensorCount: 8,
    status: 'ACTIVE',
  },
  {
    id: 'san-isidro',
    name: 'Parque Central',
    address: 'Av. Camino Real 820, San Isidro',
    administratorId: 'user-2',
    sensorCount: 10,
    status: 'ACTIVE',
  },
  {
    id: 'barranco',
    name: 'Alameda Barranco',
    address: 'Av. Grau 410, Barranco',
    administratorId: 'user-3',
    sensorCount: 6,
    status: 'ACTIVE',
  },
  {
    id: 'surco',
    name: 'Patio del Sol',
    address: 'Av. El Derby 240, Santiago de Surco',
    administratorId: 'user-4',
    sensorCount: 4,
    status: 'ACTIVE',
  },
  {
    id: 'magdalena',
    name: 'Terrazas del Mar',
    address: 'Av. Brasil 3760, Magdalena del Mar',
    administratorId: 'user-5',
    sensorCount: 3,
    status: 'SUSPENDED',
  },
  {
    id: 'san-miguel',
    name: 'Residencial Escardó',
    address: 'Av. Rafael Escardó 610, San Miguel',
    administratorId: 'user-6',
    sensorCount: 5,
    status: 'ACTIVE',
  },
];

const names = [
  'Ana Torres',
  'Javier Rojas',
  'Mónica del Valle',
  'Diego Salazar',
  'Karina León',
  'Luis Paredes',
  'Patricia Silva',
  'Eduardo Reyes',
  'Rocío Flores',
  'Miguel Santos',
  'Paola Cruz',
  'Andrés Quiroz',
  'Lucía Romero',
  'Renato Vidal',
  'Carmen Rivas',
  'Elena Álvarez',
  'Gabriel Soto',
  'Verónica Lazo',
  'Nicolás Medina',
  'Andrea Mora',
  'Arturo Díaz',
  'Cecilia García',
  'Pablo Ramos',
  'Diana Herrera',
  'Jorge Fuentes',
  'Daniela Ortiz',
  'Óscar Vega',
  'Claudia Castro',
  'Joaquín Reyes',
  'Rosa Muñoz',
  'Mariana Ríos',
  'Felipe Luna',
  'Irene Lozano',
  'Gonzalo Arias',
  'Isabel Ruiz',
  'Milagros Soto',
  'Teresa Mora',
  'José Vera',
];

export function platformDemoData(now = new Date()): PlatformSnapshot {
  const days = (value: number) => new Date(now.valueOf() + value * 86_400_000).toISOString();
  const users: PlatformUser[] = names.map((name, index) => {
    const daysAgo = (index * index * 7 + index * 17) % 177;
    const building = buildings[index % buildings.length];
    return {
      id: 'user-' + (index + 1),
      name,
      email:
        name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll(' ', '.') +
        '@example.test',
      phone: index % 3 === 0 ? '+51900000' + String(100 + index) : '',
      role: index < 8 ? 'ADMINISTRATOR' : 'RESIDENT',
      status: index < 8 || index % 7 !== 0 ? 'ACTIVE' : index % 2 ? 'INVITED' : 'SUSPENDED',
      buildingIds: index > 8 && index % 9 === 0 ? [] : [building.id],
      createdAt: days(-daysAgo),
      lastAccessAt: index > 8 && index % 7 === 0 ? null : days(-Math.min(daysAgo, index % 25)),
      supportExpiresAt: null,
      smsConsent: index > 7 && index % 3 === 0 && index % 7 !== 0,
    };
  });
  users.push(
    {
      id: 'demo-platform',
      name: 'Valeria Campos',
      email: 'platform@rumi.test',
      phone: '',
      role: 'PLATFORM_ADMIN',
      status: 'ACTIVE',
      buildingIds: [],
      createdAt: days(-185),
      lastAccessAt: days(0),
      supportExpiresAt: null,
      smsConsent: false,
    },
    {
      id: 'demo-platform-support',
      name: 'Mateo Arce',
      email: 'platform-support@rumi.test',
      phone: '',
      role: 'PLATFORM_SUPPORT',
      status: 'ACTIVE',
      buildingIds: [],
      createdAt: days(-34),
      lastAccessAt: days(-1),
      supportExpiresAt: days(18),
      smsConsent: false,
    },
    {
      id: 'support-2',
      name: 'Sofía Luna',
      email: 'sofia.luna@example.test',
      phone: '',
      role: 'PLATFORM_SUPPORT',
      status: 'INVITED',
      buildingIds: [],
      createdAt: days(-4),
      lastAccessAt: null,
      supportExpiresAt: days(6),
      smsConsent: false,
    },
  );
  const subscriptions: PlatformSnapshot['subscriptions'] = buildings.flatMap((building, index) => {
    if (index === 5) return [];
    const monthly = index % 2 === 1;
    return [
      {
        id: 'subscription-' + (index + 1),
        buildingId: building.id,
        plan: monthly ? 'MONTHLY' : 'ANNUAL',
        status: index === 3 ? 'PENDING_PAYMENT' : index === 4 ? 'EXPIRED' : 'ACTIVE',
        startsAt: index === 3 ? null : days(monthly ? -13 : -342 - index),
        expiresAt: index === 3 ? null : days(index === 4 ? -5 : index === 2 ? 21 : 17 + index),
        amount: monthly ? 199 : 1990,
        paymentMethod: index === 3 ? null : index === 1 ? 'yape' : index === 2 ? 'visa' : 'master',
      },
    ];
  });
  const audit: AuditEntry[] = [
    {
      id: 'audit-1',
      actorId: 'demo-platform-support',
      actor: 'Mateo Arce',
      actorRole: 'PLATFORM_SUPPORT',
      action: 'sendInvite',
      targetId: users[21].id,
      target: users[21].email,
      reason: 'Solicitud registrada por la administración del edificio.',
      occurredAt: days(-1),
    },
    {
      id: 'audit-2',
      actorId: 'demo-platform',
      actor: 'Valeria Campos',
      actorRole: 'PLATFORM_ADMIN',
      action: 'changeAdministrator',
      targetId: 'miraflores',
      target: 'Torre Miraflores',
      reason: 'Actualización del responsable de la junta de propietarios.',
      occurredAt: days(-3),
    },
  ];
  const firstOfMonth =
    new Date(now.getTime() - 5 * 3_600_000).toISOString().slice(0, 7) + '-01T12:00:00-05:00';
  return {
    buildings: structuredClone(buildings),
    users,
    subscriptions,
    audit,
    revenue: [
      { paidAt: firstOfMonth, amount: 1990 },
      { paidAt: firstOfMonth, amount: 199 },
      { paidAt: days(-35), amount: 199 },
    ],
  };
}
