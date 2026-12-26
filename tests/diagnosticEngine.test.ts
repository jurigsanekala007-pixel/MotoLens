import assert from 'node:assert/strict';
import {
  evaluateMechanicMeasurements,
  evaluateSafety,
  mergeSafety,
  parseSymptomIntent,
} from '../src/lib/safetyEngine.ts';
import {
  classifyExternalSourceTier,
  clampText,
  isAllowedImageMime,
  sanitizeSafeWebUrl,
} from '../src/lib/validation.ts';
import {
  VEHICLE_FAMILIES,
  getDefaultFamilyForCategory,
  getVehicleFamilyById,
} from '../src/data/vehicleFamilies.ts';
import { retrieveKnowledgeChunks } from '../src/data/knowledgeBase.ts';
import { resolveVisualAsset } from '../src/data/visualAssetResolver.ts';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS  ${name}`);
}

// 1. Generic Vehicle Families (Blueprint §4 & MVP 3-5 families)
test('Vehicle schema has 5 brand-neutral families with complete specs', () => {
  assert.equal(VEHICLE_FAMILIES.length, 5);
  for (const fam of VEHICLE_FAMILIES) {
    assert.ok(fam.specs.displacementCc.length > 0);
    assert.ok(fam.specs.fuelDelivery.length > 0);
    assert.ok(fam.specs.coolingSystem.length > 0);
    assert.ok(fam.specs.transmission.length > 0);
    assert.ok(fam.specs.brakeSystem.length > 0);
    assert.ok(fam.compatibleComponents.length >= 6);
  }
  assert.equal(getDefaultFamilyForCategory('karburator').id, 'karburator_100_150');
  assert.equal(getVehicleFamilyById('sport_injeksi_150_250').category, 'sport_injeksi');
});

// 2. Applicability-filtered RAG Isolation (Blueprint §7)
test('RAG retrieval isolates carburetor vs EFI cooling docs strictly', () => {
  const carbDocs = retrieveKnowledgeChunks({
    familyId: 'karburator_100_150',
    query: 'karburator',
    limit: 5,
  });
  assert.ok(carbDocs.some((d) => d.id === 'kb-carburetor-jets'));

  const skutikDocs = retrieveKnowledgeChunks({
    familyId: 'skutik_injeksi_150_160',
    query: 'radiator overheat',
    limit: 5,
  });
  assert.ok(skutikDocs.some((d) => d.id === 'kb-coolant-overheat'));
  assert.ok(!skutikDocs.some((d) => d.id === 'kb-carburetor-jets'));
});

// 3. Safety Decision Engine Hard Gate (Blueprint §11 & §18)
test('Safety engine escalates brake failure to CRITICAL', () => {
  const res = evaluateSafety({ text: 'Rem blong mendadak saat turunan dan tidak pakem' });
  assert.equal(res.level, 'CRITICAL');
  assert.equal(res.escalation_required, true);
  assert.equal(res.ride_recommendation, 'turn_off_call_professional');
});

test('Safety engine escalates fuel leak to CRITICAL', () => {
  const res = evaluateSafety({ text: 'Ada bocor bensin dari selang dekat tangki' });
  assert.equal(res.level, 'CRITICAL');
  assert.equal(res.escalation_required, true);
});

test('Safety engine escalates electrical smoke/fire to CRITICAL', () => {
  const res = evaluateSafety({ text: 'Keluar asap kabel dan bau gosong di bawah jok' });
  assert.equal(res.level, 'CRITICAL');
  assert.equal(res.escalation_required, true);
});

test('Safety engine escalates overheat/oil age >= 4000km to WARNING', () => {
  const res = evaluateSafety({ symptomIds: ['overheat'], oilAgeKm: 4200 });
  assert.equal(res.level, 'WARNING');
  assert.equal(res.escalation_required, true);
});

test('Safety engine returns NORMAL with no hazards', () => {
  const res = evaluateSafety({ text: '' });
  assert.equal(res.level, 'NORMAL');
  assert.equal(res.escalation_required, false);
});

test('mergeSafety never lets AI downgrade server CRITICAL level', () => {
  const serverCritical = evaluateSafety({ text: 'Rem blong' });
  const aiNormal = evaluateSafety({ text: '' });
  const merged = mergeSafety(serverCritical, aiNormal);
  assert.equal(merged.level, 'CRITICAL');
  assert.equal(merged.escalation_required, true);
});

// 4. Symptom Intent Parser (ambiguous & multi-symptom)
test('parseSymptomIntent parses multi-symptom Indonesian complaint accurately', () => {
  const parsed = parseSymptomIntent(
    'Motor brebet di putaran atas dan tenaga hilang saat tanjakan kemarin'
  );
  assert.ok(parsed.symptoms.includes('engine_misfire_or_bogging'));
  assert.ok(parsed.symptoms.includes('power_loss_under_load'));
  assert.ok(parsed.conditions.includes('high_rpm'));
  assert.ok(parsed.conditions.includes('under_load_uphill'));
  assert.equal(parsed.vehicle_state, 'mesin menyala');
});

// 5. Mechanic Measurements Evaluator (Evidence for/against)
test('evaluateMechanicMeasurements flags low fuel pressure and healthy battery', () => {
  const findings = evaluateMechanicMeasurements({
    batteryRestV: '12.6',
    fuelPressurePsi: '28',
    compressionPsi: '105',
  });
  const batt = findings.find((f) => f.componentId === 'battery_ecu');
  const pump = findings.find((f) => f.componentId === 'fuel_pump_module');
  const comp = findings.find((f) => f.componentId === 'crank_piston');
  assert.equal(batt?.polarity, 'against');
  assert.equal(pump?.polarity, 'for');
  assert.equal(comp?.polarity, 'for');
});

// 6. Visual Asset Resolver (Dual Visual Honesty, Blueprint section 9)
test('Visual asset resolver labels conceptual images explicitly', () => {
  const res = resolveVisualAsset({
    componentId: 'fuel_injector_assy',
    category: 'matic_injeksi',
    familyId: 'skutik_injeksi_150_160',
    variantConfirmed: true,
  });
  assert.equal(res.isConceptual, true);
  assert.match(res.badgeLabel, /ILUSTRASI AI — BUKAN DIAGRAM RESMI/i);
  assert.ok(res.licenseNote.length > 0);
});

// 7. External URL Sanitization & Source Priority Tiers (Blueprint §3 & Security)
test('sanitizeSafeWebUrl blocks unsafe schemes and private/local addresses', () => {
  assert.equal(sanitizeSafeWebUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeWebUrl('http://localhost:3000/api'), null);
  assert.equal(sanitizeSafeWebUrl('http://127.0.0.1/admin'), null);
  assert.equal(sanitizeSafeWebUrl('http://169.254.169.254/latest/meta-data'), null);
  assert.equal(sanitizeSafeWebUrl('http://192.168.1.1/router'), null);
  assert.ok(sanitizeSafeWebUrl('https://www.astra-honda.com/product'));
});

test('classifyExternalSourceTier prioritizes manuals/official over forums', () => {
  const manual = classifyExternalSourceTier('https://example.com/service-manual.pdf', 'Manual Servis');
  const forum = classifyExternalSourceTier('https://www.kaskus.co.id/thread/123', 'Diskusi Forum');
  assert.equal(manual.sourceTier, 2);
  assert.equal(forum.sourceTier, 6);
  assert.ok(manual.sourceTier < forum.sourceTier);
});

test('isAllowedImageMime and clampText enforce upload and payload boundaries', () => {
  assert.equal(isAllowedImageMime('image/jpeg'), true);
  assert.equal(isAllowedImageMime('image/png'), true);
  assert.equal(isAllowedImageMime('image/webp'), true);
  assert.equal(isAllowedImageMime('image/svg+xml'), false);
  assert.equal(clampText('  hello world  ', 5), 'hello');
});

console.log(`\nALL ${passed} DIAGNOSTIC & SAFETY TESTS PASSED`);
