// Location resolution (PR-LOC-01/02/19/20). One postcode → collection branch
// (nearest) and delivery branch (coverage). Production: Google geolocation +
// D365/integration coverage data (E28, N08).
import { isValidUkPostcode, normalisePostcode, outwardCode } from '../lib/postcode';
import { supabase } from './client';
import { distanceKm } from './rules';
import { simulatedLatency } from './simulate';
import type { BranchRef, LocationResult } from './types';

export async function resolveLocation(input: string): Promise<LocationResult> {
  const postcode = normalisePostcode(input);
  if (!isValidUkPostcode(postcode)) return { status: 'invalid', postcode };
  await simulatedLatency();
  const db = supabase();
  const outward = outwardCode(postcode);

  const [district, branches, coverage] = await Promise.all([
    db
      .from('postcode_districts')
      .select('latitude, longitude')
      .eq('outward_code', outward)
      .maybeSingle(),
    db.from('branches').select('id, code, name, latitude, longitude'),
    db.from('delivery_coverage').select('branch_id').eq('outward_code', outward).maybeSingle(),
  ]);
  if (district.error || branches.error || coverage.error)
    return { status: 'unavailable', postcode };
  if (!district.data) return { status: 'unknown', postcode };

  const here = { lat: Number(district.data.latitude), lng: Number(district.data.longitude) };
  const nearest = [...branches.data].sort(
    (a, b) =>
      distanceKm(here, { lat: Number(a.latitude), lng: Number(a.longitude) }) -
      distanceKm(here, { lat: Number(b.latitude), lng: Number(b.longitude) }),
  )[0];
  if (!nearest) return { status: 'unavailable', postcode };

  const ref = (b: { id: string; code: string; name: string }): BranchRef => ({
    id: b.id,
    code: b.code,
    name: b.name,
  });
  const delivery = coverage.data
    ? branches.data.find((b) => b.id === coverage.data?.branch_id)
    : undefined;

  return {
    status: 'resolved',
    postcode,
    collectionBranch: ref(nearest),
    deliveryBranch: delivery ? ref(delivery) : null,
  };
}
