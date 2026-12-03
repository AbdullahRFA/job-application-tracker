import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RmgDepartment,
  RmgEmployerType,
  RmgProductCategory,
} from '@prisma/client';
import {
  createRmgJobSchema,
  getRmgComplianceFlags,
} from '../src/validators/rmgJobValidator';

test('createRmgJobSchema validates Bangladesh RMG & Textile job fields', () => {
  const valid = createRmgJobSchema.parse({
    companyName: 'DBL Group',
    postName: 'Senior Merchandiser (Knit)',
    employerType: RmgEmployerType.COMPOSITE_FACTORY,
    productCategory: RmgProductCategory.KNITWEAR,
    department: RmgDepartment.MERCHANDISING,
    buyerPortfolio: 'H&M, Puma, Esprit',
    technicalSkills: 'Costing, Consumption, TNA Calendar',
    auditStandards: 'BSCI, SEDEX/SMETA, HIGG Index, LEED',
    degreeAlignment: 'B.Sc. in Textile Engineering or BGMEA/BUFT Diploma',
    industrialZone: 'Kashimpur, Gazipur',
    workweekRule: '6 days (Saturday–Thursday)',
    transportOrFoodFacility: true,
    closingDate: '2026-12-30T17:00:00.000Z',
  });

  assert.equal(valid.companyName, 'DBL Group');
  assert.equal(valid.employerType, RmgEmployerType.COMPOSITE_FACTORY);
  assert.equal(valid.productCategory, RmgProductCategory.KNITWEAR);
  assert.equal(valid.transportOrFoodFacility, true);
});

test('getRmgComplianceFlags highlights factory floor, 6-day workweek, buyer portfolio, and audit standards', () => {
  const flags = getRmgComplianceFlags({
    employerType: RmgEmployerType.COMPOSITE_FACTORY,
    workweekRule: '6 days (Sat–Thu)',
    buyerPortfolio: 'Inditex / Zara, H&M',
    auditStandards: 'BSCI, WRAP, RSC safety',
    industrialZone: 'Ashulia, Savar',
    transportOrFoodFacility: true,
    ageOrBondRule: 'Age max 28, 2-year MT bond',
  });

  assert.equal(flags.isFactoryFloorRole, true);
  assert.equal(flags.isSixDayWorkweek, true);
  assert.equal(flags.requiresBuyerExperience, true);
  assert.equal(flags.requiresAuditStandards, true);
  assert.equal(flags.reminders.length, 5);
});
