'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  RmgDepartment,
  RmgEmployerType,
  RmgJobApplication,
  RmgJobStatus,
  RmgProductCategory,
} from '@/types';

interface Props {
  open: boolean;
  initial?: RmgJobApplication | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

const EMPLOYER_TYPES: { value: RmgEmployerType; label: string }[] = [
  { value: 'COMPOSITE_FACTORY', label: 'Garment Factory / Composite Group' },
  { value: 'BUYING_HOUSE_LIAISON', label: 'Buying House / Brand Liaison Office' },
  { value: 'TEXTILE_MILL', label: 'Backward Linkage / Textile Mill' },
  { value: 'ACCESSORIES_TRIM', label: 'Accessories & Packaging' },
];

const PRODUCT_CATEGORIES: { value: RmgProductCategory; label: string }[] = [
  { value: 'KNITWEAR', label: 'Knitwear (T-shirt, Polo, Hoodie, Sportswear)' },
  { value: 'WOVEN', label: 'Woven (Denim, Shirt, Trouser, Jacket)' },
  { value: 'SWEATER_FLAT_KNIT', label: 'Sweater / Flat Knit (Jacquard/Stoll/Shima)' },
  { value: 'TEXTILE_DYEING_FINISHING', label: 'Textile / Spinning / Dyeing / Finishing' },
  { value: 'MULTI_CATEGORY', label: 'Multi-Category' },
];

const DEPARTMENTS: { value: RmgDepartment; label: string }[] = [
  { value: 'MERCHANDISING', label: 'Merchandising (Marketing & Production)' },
  { value: 'IE_AND_PRODUCTION', label: 'Industrial Engineering (IE) & Production' },
  { value: 'QA_QC_GPQ', label: 'Quality Assurance (QA / QC / GPQ)' },
  { value: 'COMPLIANCE_HR_SUSTAINABILITY', label: 'Compliance, HR & Sustainability' },
  { value: 'COMMERCIAL_LC_SUPPLY_CHAIN', label: 'Commercial, Supply Chain & LC' },
  { value: 'TEXTILE_DYEING_KNITTING', label: 'Textile, Dyeing & Knitting' },
  { value: 'MANAGEMENT_TRAINEE', label: 'Management Trainee (MT)' },
];

const STATUSES: { value: RmgJobStatus; label: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'TECHNICAL_OR_APTITUDE_TEST', label: 'Technical / Aptitude Test' },
  { value: 'BUYER_OR_TECH_INTERVIEW', label: 'Buyer / Tech Interview' },
  { value: 'FACTORY_FLOOR_ASSESSMENT', label: 'Factory Floor Assessment' },
  { value: 'FINAL_HR_NEGOTIATION', label: 'Final HR Negotiation' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received' },
  { value: 'REJECTED', label: 'Rejected' },
];

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function RmgJobModal({ open, initial, shareToken, onClose, onSaved }: Props) {
  const [companyName, setCompanyName] = useState('');
  const [postName, setPostName] = useState('');
  const [employerType, setEmployerType] = useState<RmgEmployerType>('COMPOSITE_FACTORY');
  const [productCategory, setProductCategory] = useState<RmgProductCategory>('KNITWEAR');
  const [department, setDepartment] = useState<RmgDepartment>('MERCHANDISING');
  const [buyerPortfolio, setBuyerPortfolio] = useState('');
  const [technicalSkills, setTechnicalSkills] = useState('');
  const [auditStandards, setAuditStandards] = useState('');
  const [degreeAlignment, setDegreeAlignment] = useState('');
  const [ageOrBondRule, setAgeOrBondRule] = useState('');
  const [industrialZone, setIndustrialZone] = useState('');
  const [workweekRule, setWorkweekRule] = useState('');
  const [transportOrFoodFacility, setTransportOrFoodFacility] = useState(false);
  const [shiftOrPeakHours, setShiftOrPeakHours] = useState('');
  const [salaryPackage, setSalaryPackage] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<RmgJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setCompanyName(initial.companyName);
      setPostName(initial.postName);
      setEmployerType(initial.employerType);
      setProductCategory(initial.productCategory);
      setDepartment(initial.department);
      setBuyerPortfolio(initial.buyerPortfolio ?? '');
      setTechnicalSkills(initial.technicalSkills ?? '');
      setAuditStandards(initial.auditStandards ?? '');
      setDegreeAlignment(initial.degreeAlignment ?? '');
      setAgeOrBondRule(initial.ageOrBondRule ?? '');
      setIndustrialZone(initial.industrialZone ?? '');
      setWorkweekRule(initial.workweekRule ?? '');
      setTransportOrFoodFacility(initial.transportOrFoodFacility);
      setShiftOrPeakHours(initial.shiftOrPeakHours ?? '');
      setSalaryPackage(initial.salaryPackage ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toDateTimeLocal(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setCompanyName('');
      setPostName('');
      setEmployerType('COMPOSITE_FACTORY');
      setProductCategory('KNITWEAR');
      setDepartment('MERCHANDISING');
      setBuyerPortfolio('');
      setTechnicalSkills('');
      setAuditStandards('');
      setDegreeAlignment('');
      setAgeOrBondRule('');
      setIndustrialZone('');
      setWorkweekRule('');
      setTransportOrFoodFacility(false);
      setShiftOrPeakHours('');
      setSalaryPackage('');
      setPortalUrl('');
      setCircularUrl('');
      setClosingDate('');
      setStatus('NOT_APPLIED_YET');
      setNotes('');
    }
    setError(null);
  }, [initial, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        companyName,
        postName,
        employerType,
        productCategory,
        department,
        buyerPortfolio: buyerPortfolio || null,
        technicalSkills: technicalSkills || null,
        auditStandards: auditStandards || null,
        degreeAlignment: degreeAlignment || null,
        ageOrBondRule: ageOrBondRule || null,
        industrialZone: industrialZone || null,
        workweekRule: workweekRule || null,
        transportOrFoodFacility,
        shiftOrPeakHours: shiftOrPeakHours || null,
        salaryPackage: salaryPackage || null,
        portalUrl: portalUrl || null,
        circularUrl: circularUrl || null,
        closingDate: new Date(closingDate).toISOString(),
        status,
        notes: notes || null,
      };

      if (shareToken) {
        if (initial) {
          await api.patch(`/shares/public/${shareToken}/rmg-jobs/${initial.id}`, payload);
        } else {
          await api.post(`/shares/public/${shareToken}/rmg-jobs`, payload);
        }
      } else if (initial) {
        await api.patch(`/rmg-jobs/${initial.id}`, payload);
      } else {
        await api.post('/rmg-jobs', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save RMG/Textile circular'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initial ? 'Edit RMG / Textile Circular' : 'Add RMG / Textile Circular'}
            </h2>
            <p className="text-xs text-slate-500">
              Track Factory vs Buying House, Knit/Woven/Sweater category, buyer portfolio, SMV/TNA/AQL, and compliance audits.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Factory / Buying House / Mill *
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., DBL Group, Ha-Meem, H&M Liaison, Li & Fung"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Post / Designation *
              </label>
              <input
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., Senior Merchandiser, IE Executive, GPQ, Compliance Officer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Employer Type</label>
              <select
                value={employerType}
                onChange={(e) => setEmployerType(e.target.value as RmgEmployerType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                {EMPLOYER_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Product Category</label>
              <select
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value as RmgProductCategory)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as RmgDepartment)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RmgJobStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-orange-800">
              1. Buyer Portfolio, Technical Skills &amp; Compliance
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Buyer Portfolio
                </label>
                <input
                  value={buyerPortfolio}
                  onChange={(e) => setBuyerPortfolio(e.target.value)}
                  placeholder="e.g., Inditex/Zara, H&M, Primark, Gap, PVH"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Technical Skills / ERP
                </label>
                <input
                  value={technicalSkills}
                  onChange={(e) => setTechnicalSkills(e.target.value)}
                  placeholder="e.g., SMV, TNA, AQL 1.5/2.5, BB LC, UD/UP, Fast React"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Audit &amp; Safety Standards
                </label>
                <input
                  value={auditStandards}
                  onChange={(e) => setAuditStandards(e.target.value)}
                  placeholder="e.g., BSCI, WRAP, SEDEX/SMETA, HIGG, LEED, RSC, BLA 2006"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Degree / Diploma Alignment
                </label>
                <input
                  value={degreeAlignment}
                  onChange={(e) => setDegreeAlignment(e.target.value)}
                  placeholder="e.g., B.Sc. Textile (BUTEX), IPE, BBA, BGMEA/BUFT"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              2. Industrial Zone, Workweek &amp; Commute
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Industrial Zone / Office Location
                </label>
                <input
                  value={industrialZone}
                  onChange={(e) => setIndustrialZone(e.target.value)}
                  placeholder="e.g., Kashimpur Gazipur / Ashulia DEPZ / Gulshan Dhaka"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Workweek Rule
                </label>
                <input
                  value={workweekRule}
                  onChange={(e) => setWorkweekRule(e.target.value)}
                  placeholder="e.g., 6 days (Sat–Thu) / 5 days (Sun–Thu)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Working Hours / Shipment Peaks
                </label>
                <input
                  value={shiftOrPeakHours}
                  onChange={(e) => setShiftOrPeakHours(e.target.value)}
                  placeholder="e.g., Factory production hours / 9 AM – 6 PM"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Age Limit / MT Bond Rule
                </label>
                <input
                  value={ageOrBondRule}
                  onChange={(e) => setAgeOrBondRule(e.target.value)}
                  placeholder="e.g., Age 26–28 for MT, 2-year service bond"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={transportOrFoodFacility}
                onChange={(e) => setTransportOrFoodFacility(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              Staff transport bus from Dhaka (Uttara/Mirpur/Mohakhali) or food/accommodation provided
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Closing Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Salary Package
              </label>
              <input
                value={salaryPackage}
                onChange={(e) => setSalaryPackage(e.target.value)}
                placeholder="e.g., Negotiable / BDT 55,000 + Lunch + Transport"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Portal / Bdjobs / LinkedIn URL
              </label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Circular URL
              </label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Private Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Costing formulas, buyer compliance prep, or factory contact..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Circular'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
