import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function ClaimDetailsPane({ claimId }) {
    const [claim, setClaim] = useState(null);
    const [patientName, setPatientName] = useState('');
    const [providerName, setProviderName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadClaimContextData = async () => {
            setLoading(true);
            setError(null);
            try {
                // 1. Fetch exact Claim resource
                const data = await fetchFHIR(`/Claim/${claimId}`);
                setClaim(data);

                // 2. Resolve Referenced Patient Context
                const ptRef = data.patient?.reference;
                if (ptRef && ptRef.startsWith('Patient/')) {
                    const pId = ptRef.split('/').pop();
                    try {
                        const pData = await fetchFHIR(`/Patient/${pId}`);
                        setPatientName(`${pData.name?.[0]?.given?.join(' ') || ''} ${pData.name?.[0]?.family || ''}`.trim() || `Patient #${pId}`);
                    } catch {
                        setPatientName(data.patient?.display || `Patient ID: ${pId}`);
                    }
                }

                // 3. Resolve Referenced Provider Context (Organization or Practitioner)
                const provRef = data.provider?.reference;
                if (provRef) {
                    const provId = provRef.split('/').pop();
                    const endpoint = provRef.startsWith('Organization/') ? `/Organization/${provId}` : `/Practitioner/${provId}`;
                    try {
                        const provData = await fetchFHIR(endpoint);
                        const name = endpoint.includes('Organization')
                            ? provData.name
                            : `${provData.name?.[0]?.given?.join(' ') || ''} ${provData.name?.[0]?.family || ''}`.trim();
                        setProviderName(name || `Provider #${provId}`);
                    } catch {
                        setProviderName(data.provider?.display || `Provider ID: ${provId}`);
                    }
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (claimId) loadClaimContextData();
    }, [claimId]);

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading financial billing ledger...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
    if (!claim) return <div className="flex-1 flex justify-center items-center text-slate-400">Claim resource profile empty</div>;

    const patientId = claim.patient?.reference?.split('/').pop();
    const providerId = claim.provider?.reference?.split('/').pop();
    const isOrgProvider = claim.provider?.reference?.startsWith('Organization/');

    const statusColors = {
        active: 'bg-green-50 text-green-700 border-green-200',
        draft: 'bg-blue-50 text-blue-700 border-blue-200',
        cancelled: 'bg-red-50 text-red-700 border-red-200'
    };

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Detail Upper Header Anchor */}
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Adjudication Claim Admittance Log
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono border">{claim.id}</span>
                </div>
            </div>

            {/* Content Space layout */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">

                {/* --- Core Administrative Data Card --- */}
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-base text-slate-800 font-bold flex justify-between items-center">
                            <span className="capitalize">{claim.type?.coding?.[0]?.display || claim.type?.text || 'Standard Institutional Claim'}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${statusColors[claim.status] || 'bg-slate-50'}`}>
                                {claim.status}
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 grid grid-cols-2 gap-6 text-sm">
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Claim Use Intent</div>
                            <span className="inline-block bg-blue-50 text-blue-700 font-mono text-[11px] px-1.5 py-0.5 rounded border border-blue-100 uppercase font-semibold">
                                {claim.use || 'claim'}
                            </span>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Total Billable Amount</div>
                            <div className="text-lg font-bold text-slate-900 mt-0.5">
                                {claim.total?.value !== undefined ? `${claim.total.value} ${claim.total.currency || 'USD'}` : '—'}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Subject Patient</div>
                            <div className="mt-1">
                                {patientId ? (
                                    <Link to={`/patient/${patientId}`} className="text-blue-600 hover:text-blue-800 hover:underline font-semibold flex items-center gap-1 text-[13.5px]">
                                        👤 {patientName}
                                    </Link>
                                ) : <span className="text-slate-700 font-medium">{patientName}</span>}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Billing Provider Resource</div>
                            <div className="mt-1">
                                {providerId ? (
                                    <Link
                                        to={isOrgProvider ? `/organizations/${providerId}` : `/practitioners/${providerId}`}
                                        className="text-slate-700 hover:text-blue-600 hover:underline font-semibold flex items-center gap-1 text-[13.5px]"
                                    >
                                        {isOrgProvider ? '🏥' : '🩺'} {providerName}
                                    </Link>
                                ) : <span className="text-slate-700 font-medium">{providerName}</span>}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Insurer / Payer organization</div>
                            <div className="font-semibold text-slate-800 mt-0.5">
                                🏢 {claim.insurer?.display || claim.insurer?.reference?.split('/').pop() || '—'}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Created Date Timestamp</div>
                            <div className="font-semibold text-slate-800 mt-0.5">{claim.created ? new Date(claim.created).toLocaleString() : '—'}</div>
                        </div>
                    </CardContent>
                </Card>

                {/* --- Clinical Diagnoses & Procedures Grid Row --- */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {/* Diagnoses Card block */}
                    <Card className="bg-white shadow-sm border-slate-200 overflow-hidden">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                            <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Diagnoses Matrix</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 max-h-48 overflow-y-auto divide-y divide-slate-100">
                            {!claim.diagnosis || claim.diagnosis.length === 0 ? (
                                <div className="p-4 text-center text-slate-400 text-xs">No clinical diagnoses logged</div>
                            ) : (
                                claim.diagnosis.map((d, index) => (
                                    <div key={index} className="p-3 text-xs flex gap-3 items-start hover:bg-slate-50/50">
                                        <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">#{d.sequence || index + 1}</span>
                                        <div className="font-medium text-slate-800">
                                            {d.diagnosisCodeableConcept?.text || d.diagnosisCodeableConcept?.coding?.[0]?.display || 'Unspecified Condition'}
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {/* Procedures Card block */}
                    <Card className="bg-white shadow-sm border-slate-200 overflow-hidden">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                            <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Procedures Handled</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 max-h-48 overflow-y-auto divide-y divide-slate-100">
                            {!claim.procedure || claim.procedure.length === 0 ? (
                                <div className="p-4 text-center text-slate-400 text-xs">No medical procedures tracked</div>
                            ) : (
                                claim.procedure.map((p, index) => (
                                    <div key={index} className="p-3 text-xs flex gap-3 items-start hover:bg-slate-50/50">
                                        <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">#{p.sequence || index + 1}</span>
                                        <div className="font-medium text-slate-800">
                                            {p.procedureCodeableConcept?.text || p.procedureCodeableConcept?.coding?.[0]?.display || 'Unspecified Procedure Artifact'}
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* --- Claim Line Items Sub-Table --- */}
                <Card className="bg-white shadow-sm border-slate-200 overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Billable Line Items breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-4 py-2.5">Seq</th>
                                    <th className="px-4 py-2.5">Product / Service Description</th>
                                    <th className="px-4 py-2.5 text-right">Qty</th>
                                    <th className="px-4 py-2.5 text-right">Unit Price</th>
                                    <th className="px-4 py-2.5 text-right">Net Cost</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {!claim.item || claim.item.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="p-4 text-center text-slate-400">No individual item rows initialized</td>
                                    </tr>
                                ) : (
                                    claim.item.map((item, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50/50">
                                            <td className="px-4 py-3 font-mono text-slate-400 font-bold">{item.sequence || idx + 1}</td>
                                            <td className="px-4 py-3 font-medium text-slate-900">
                                                {item.productOrService?.text || item.productOrService?.coding?.[0]?.display || 'General Healthcare Provision'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">{item.quantity?.value ?? 1}</td>
                                            <td className="px-4 py-3 text-right font-mono text-slate-600">
                                                {item.unitPrice?.value !== undefined ? `${item.unitPrice.value} ${item.unitPrice.currency || ''}` : '—'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                                {item.net?.value !== undefined ? `${item.net.value} ${item.net.currency || ''}` : '—'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                {/* Payload JSON Diagnostics Card */}
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="py-3 border-b border-slate-100">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                        <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
                            {JSON.stringify(claim, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}