// src/components/CoverageDetailsPane.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function CoverageDetailsPane({ covId }) {
  const [coverage, setCoverage] = useState(null);
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [payorName, setPayorName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadCoverageDataMatrix = async () => {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch Coverage Resource
        const data = await fetchFHIR(`/Coverage/${covId}`);
        setCoverage(data);

        // 2. Resolve Beneficiary (Patient) Name Context safely
        const beneRef = data.beneficiary?.reference;
        if (beneRef && beneRef.startsWith('Patient/')) {
          const pId = beneRef.split('/').pop();
          try {
            const pData = await fetchFHIR(`/Patient/${pId}`);
            setBeneficiaryName(`${pData.name?.[0]?.given?.join(' ') || ''} ${pData.name?.[0]?.family || ''}`.trim() || `Patient #${pId}`);
          } catch {
            setBeneficiaryName(data.beneficiary?.display || `Patient ID: ${pId}`);
          }
        }

        // 3. Resolve Payor (Organization / Insurer) Name Context safely
        const payorRef = data.payor?.[0]?.reference;
        if (payorRef && payorRef.startsWith('Organization/')) {
          const orgId = payorRef.split('/').pop();
          try {
            const orgData = await fetchFHIR(`/Organization/${orgId}`);
            setPayorName(orgData.name || `Organization #${orgId}`);
          } catch {
            setPayorName(data.payor?.[0]?.display || `Insurer ID: ${orgId}`);
          }
        } else {
          setPayorName(data.payor?.[0]?.display || 'Alternative Payer Node');
        }

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    if (covId) loadCoverageDataMatrix();
  }, [covId]);

  if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading insurance policy metrics...</div>;
  if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
  if (!coverage) return <div className="flex-1 flex justify-center items-center text-slate-400">Policy resource matrix empty</div>;

  const beneficiaryId = coverage.beneficiary?.reference?.split('/').pop();
  const policyStatus = coverage.status || 'unknown';

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header bar tracking anchor */}
      <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
        <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
          Insurance Coverage Record
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono border">{coverage.id}</span>
        </div>
      </div>

      {/* Main Scrollable Workspace Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <Card className="bg-white shadow-sm border-slate-200">
          <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
            <CardTitle className="text-base text-slate-800 font-bold flex justify-between items-center">
              <span>{coverage.type?.coding?.[0]?.display || coverage.type?.text || 'Standard Health Insurance Plan'}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${
                policyStatus === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-50 text-slate-600'
              }`}>{policyStatus}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 grid grid-cols-2 gap-6 text-sm">
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Policy / Subscriber ID</div>
              <div className="font-mono font-bold text-slate-900 text-sm">{coverage.subscriberId || '—'}</div>
            </div>
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Insurer Payer Network</div>
              <div className="font-semibold text-slate-800 mt-0.5">🏢 {payorName}</div>
            </div>
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Covered Beneficiary</div>
              <div className="mt-1">
                {beneficiaryId ? (
                  <Link to={`/patient/${beneficiaryId}`} className="text-blue-600 hover:text-blue-800 hover:underline font-semibold flex items-center gap-1 text-[13.5px]">
                    👤 {beneficiaryName}
                  </Link>
                ) : <span className="text-slate-700 font-medium">{beneficiaryName}</span>}
              </div>
            </div>
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Beneficiary Relationship</div>
              <div className="mt-1 capitalize font-medium text-slate-700">
                {coverage.relationship?.coding?.[0]?.code || coverage.relationship?.text || 'self'}
              </div>
            </div>
            {coverage.period && (
              <div className="col-span-2">
                <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Coverage Validation Period</div>
                <div className="font-medium text-slate-800 mt-0.5 bg-slate-50 border px-3 py-1.5 rounded-md inline-block text-xs font-mono">
                  🗓️ {coverage.period.start || '—'} <span className="text-slate-400 mx-2">to</span> {coverage.period.end || 'End of Term'}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Plan Class Tracking breakdown sub-grid */}
        {coverage.class && coverage.class.length > 0 && (
          <Card className="bg-white shadow-sm border-slate-200 overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
              <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Plan Hierarchy / Class Parameters</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                  <tr>
                    <th className="px-4 py-2.5">Class Type</th>
                    <th className="px-4 py-2.5">Value Identifier</th>
                    <th className="px-4 py-2.5">Display Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {coverage.class.map((c, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5 font-mono uppercase text-blue-600 font-bold">{c.type?.coding?.[0]?.code || 'group'}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">{c.value}</td>
                      <td className="px-4 py-2.5 text-slate-600">{c.name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}

        {/* Payload Core Diagnostics Blueprint layout block */}
        <Card className="bg-white shadow-sm border-slate-200">
          <CardHeader className="py-3 border-b border-slate-100"><CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle></CardHeader>
          <CardContent className="p-4">
            <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
              {JSON.stringify(coverage, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}