import test from 'node:test';
import assert from 'node:assert/strict';
import { ShareCategory, SharePermission, ShareScope } from '@prisma/client';
import { createShareSchema, updateShareSchema } from '../src/validators/shareValidator';

test('createShareSchema allows ALL scope without applicationIds and requires IDs for SELECTED scope', () => {
  const allValid = createShareSchema.safeParse({
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(allValid.success, true);

  const selectedMissingIds = createShareSchema.safeParse({
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    applicationIds: [],
  });
  assert.equal(selectedMissingIds.success, false);

  const selectedValid = createShareSchema.safeParse({
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    applicationIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(selectedValid.success, true);
});

test('updateShareSchema validates permission toggle and active flag', () => {
  assert.equal(updateShareSchema.safeParse({ permission: SharePermission.EDIT, isActive: false }).success, true);
  assert.equal(updateShareSchema.safeParse({ permission: 'ADMIN' }).success, false);
});

test('createShareSchema validates GOVT category and govtJobIds for SELECTED scope', () => {
  const govtAllValid = createShareSchema.safeParse({
    category: ShareCategory.GOVT,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(govtAllValid.success, true);

  const govtSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.GOVT,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    govtJobIds: [],
  });
  assert.equal(govtSelectedMissing.success, false);

  const govtSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.GOVT,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    govtJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(govtSelectedValid.success, true);
});

test('createShareSchema validates UNIVERSITY category and universityJobIds for SELECTED scope', () => {
  const univAllValid = createShareSchema.safeParse({
    category: ShareCategory.UNIVERSITY,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(univAllValid.success, true);

  const univSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.UNIVERSITY,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    universityJobIds: [],
  });
  assert.equal(univSelectedMissing.success, false);

  const univSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.UNIVERSITY,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    universityJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(univSelectedValid.success, true);
});

test('createShareSchema validates BANK category and bankJobIds for SELECTED scope', () => {
  const bankAllValid = createShareSchema.safeParse({
    category: ShareCategory.BANK,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(bankAllValid.success, true);

  const bankSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.BANK,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    bankJobIds: [],
  });
  assert.equal(bankSelectedMissing.success, false);

  const bankSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.BANK,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    bankJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(bankSelectedValid.success, true);
});

test('createShareSchema validates NGO category and ngoJobIds for SELECTED scope', () => {
  const ngoAllValid = createShareSchema.safeParse({
    category: ShareCategory.NGO,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(ngoAllValid.success, true);

  const ngoSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.NGO,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    ngoJobIds: [],
  });
  assert.equal(ngoSelectedMissing.success, false);

  const ngoSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.NGO,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    ngoJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(ngoSelectedValid.success, true);
});

test('createShareSchema validates CORPORATE category and corporateJobIds for SELECTED scope', () => {
  const corpAllValid = createShareSchema.safeParse({
    category: ShareCategory.CORPORATE,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(corpAllValid.success, true);

  const corpSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.CORPORATE,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    corporateJobIds: [],
  });
  assert.equal(corpSelectedMissing.success, false);

  const corpSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.CORPORATE,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    corporateJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(corpSelectedValid.success, true);
});

test('createShareSchema validates DEFENSE category and defenseJobIds for SELECTED scope', () => {
  const defAllValid = createShareSchema.safeParse({
    category: ShareCategory.DEFENSE,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(defAllValid.success, true);

  const defSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.DEFENSE,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    defenseJobIds: [],
  });
  assert.equal(defSelectedMissing.success, false);

  const defSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.DEFENSE,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    defenseJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(defSelectedValid.success, true);
});

test('createShareSchema validates HEALTHCARE category and healthcareJobIds for SELECTED scope', () => {
  const hcAllValid = createShareSchema.safeParse({
    category: ShareCategory.HEALTHCARE,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(hcAllValid.success, true);

  const hcSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.HEALTHCARE,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    healthcareJobIds: [],
  });
  assert.equal(hcSelectedMissing.success, false);

  const hcSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.HEALTHCARE,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    healthcareJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(hcSelectedValid.success, true);
});

test('createShareSchema validates RMG category and rmgJobIds for SELECTED scope', () => {
  const rmgAllValid = createShareSchema.safeParse({
    category: ShareCategory.RMG,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(rmgAllValid.success, true);

  const rmgSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.RMG,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    rmgJobIds: [],
  });
  assert.equal(rmgSelectedMissing.success, false);

  const rmgSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.RMG,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    rmgJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(rmgSelectedValid.success, true);
});

test('createShareSchema validates AUTONOMOUS category and autonomousJobIds for SELECTED scope', () => {
  const autoAllValid = createShareSchema.safeParse({
    category: ShareCategory.AUTONOMOUS,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(autoAllValid.success, true);

  const autoSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.AUTONOMOUS,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    autonomousJobIds: [],
  });
  assert.equal(autoSelectedMissing.success, false);

  const autoSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.AUTONOMOUS,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    autonomousJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(autoSelectedValid.success, true);
});

test('createShareSchema validates MEDIA_AVIATION category and mediaAviationJobIds for SELECTED scope', () => {
  const maAllValid = createShareSchema.safeParse({
    category: ShareCategory.MEDIA_AVIATION,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(maAllValid.success, true);

  const maSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.MEDIA_AVIATION,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    mediaAviationJobIds: [],
  });
  assert.equal(maSelectedMissing.success, false);

  const maSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.MEDIA_AVIATION,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    mediaAviationJobIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(maSelectedValid.success, true);
});

test('createShareSchema validates RESEARCH category and researchAppIds for SELECTED scope', () => {
  const resAllValid = createShareSchema.safeParse({
    category: ShareCategory.RESEARCH,
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(resAllValid.success, true);

  const resSelectedMissing = createShareSchema.safeParse({
    category: ShareCategory.RESEARCH,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    researchAppIds: [],
  });
  assert.equal(resSelectedMissing.success, false);

  const resSelectedValid = createShareSchema.safeParse({
    category: ShareCategory.RESEARCH,
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    researchAppIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(resSelectedValid.success, true);
});
