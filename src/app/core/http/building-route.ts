import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

export function routeBuildingId() {
  const route = inject(ActivatedRoute);
  return toSignal(route.paramMap.pipe(map((params) => params.get('buildingId') ?? '')), {
    initialValue: route.snapshot.paramMap.get('buildingId') ?? '',
  });
}
