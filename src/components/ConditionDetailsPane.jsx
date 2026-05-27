// src/components/ConditionDetailsPane.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function ConditionDetailsPane({ condId, onEdit }) {
    const [condition, setCondition] = useState(null);
    const [patientName, setPatientName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadConditionContext = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await fetchFHIR(`/Condition/${condId}`);
                setCondition(data);

                const ref = data.subject?.reference || data.patient?.reference;
                if (ref && ref.startsWith('Patient/')) {
                    const pId = ref.split('/').pop();
                    try {
                        const pData = await fetchFHIR(`/Patient/${pId}`);
                        const given = pData.name?.[0]?.given?.join(' ') || '';
                        const family = pData.name?.[0]?.family || '';
                        setPatientName(`${given} ${family}`.trim() || `Patient #${pId}`);
                    } catch {
                        setPatientName(data.subject?.display || `Patient Reference ID: ${pId}`);
                    }
                } else {
                    setPatientName(data.subject?.display || 'Unlinked Context');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (condId) loadConditionContext();
    }, [condId]);

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading localized health issue context matrix...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
    if (!condition) return <div className="flex-1 flex justify-center items-center text-slate-400">Diagnostic profile data block empty</div>;

    const patientId = (condition.subject?.reference || condition.patient?.reference)?.split('/').pop();
    const cStatus = condition.clinicalStatus?.coding?.[0]?.code || 'unknown';

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Condition Chart Artifact
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{condition.id}</span>
                </div>
                <Button onClick={() => onEdit(condition)} variant="outline" className="h-8 text-[12px] text-blue-600 border-blue-200 hover:bg-blue-50">
                    ✏️ Edit Condition
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-base text-slate-800 font-bold">
                            {condition.code?.text || condition.code?.coding?.[0]?.display || 'Unspecified Pathology Problem'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 grid grid-cols-2 gap-6 text-sm">
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Clinical Lifecycle Status</div>
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${['active', 'recurrence', 'relapse'].includes(cStatus) ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                                }`}>{cStatus}</span>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Verification Certainty</div>
                            <span className="inline-block bg-blue-50 text-blue-700 font-mono text-[11px] px-1.5 py-0.5 rounded border border-blue-100 uppercase font-semibold">
                                {condition.verificationStatus?.coding?.[0]?.code || 'confirmed'}
                            </span>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Subject Patient Entity</div>
                            <div className="mt-1">
                                {patientId ? (
                                    <Link to={`/patient/${patientId}`} className="text-blue-600 hover:text-blue-800 hover:underline font-semibold flex items-center gap-1 text-[13.5px]">
                                        👤 {patientName}
                                    </Link>
                                ) : <span className="text-slate-700 font-medium">{patientName}</span>}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Onset Date / Timeline Period</div>
                            <div className="font-semibold text-slate-800">{condition.onsetDateTime?.split('T')[0] || '—'}</div>
                        </div>
                        {condition.abatementDateTime && (
                            <div>
                                <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Abatement Resolution Date</div>
                                <div className="font-semibold text-slate-800">{condition.abatementDateTime?.split('T')[0]}</div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="py-3 border-b border-slate-100">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                        <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
                            {JSON.stringify(condition, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}