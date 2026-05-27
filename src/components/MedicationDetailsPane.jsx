// src/components/MedicationDetailsPane.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function MedicationDetailsPane({ medId }) {
    const [medRequest, setMedRequest] = useState(null);
    const [patientName, setPatientName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadMedicationData = async () => {
            setLoading(true);
            setError(null);
            try {
                // 1. Fetch exact MedicationRequest resource
                const data = await fetchFHIR(`/MedicationRequest/${medId}`);
                setMedRequest(data);

                // 2. Concurrently resolve referenced patient identity context
                const ref = data.subject?.reference || data.patient?.reference;
                if (ref && ref.startsWith('Patient/')) {
                    const pId = ref.split('/').pop();
                    try {
                        const pData = await fetchFHIR(`/Patient/${pId}`);
                        const given = pData.name?.[0]?.given?.join(' ') || '';
                        const family = pData.name?.[0]?.family || '';
                        setPatientName(`${given} ${family}`.trim() || `Patient #${pId}`);
                    } catch (e) {
                        setPatientName(data.subject?.display || `Patient Ref: ${pId}`);
                    }
                } else {
                    setPatientName(data.subject?.display || 'No explicit patient reference link');
                }
            } catch (err) {
                setError(err.message);
            } final: {
                setLoading(false);
            }
        };
        if (medId) loadMedicationData();
    }, [medId]);

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading prescription profile matrix...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
    if (!medRequest) return <div className="flex-1 flex justify-center items-center text-slate-400">Prescription resource profile empty</div>;

    const getMedicationName = (mr) => {
        return mr.medicationCodeableConcept?.text || mr.medicationCodeableConcept?.coding?.[0]?.display || 'Unknown Compound Product';
    };

    const patientId = (medRequest.subject?.reference || medRequest.patient?.reference)?.split('/').pop();

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Detail Pane Upper Anchor */}
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Medication Request Order
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{medRequest.id}</span>
                </div>
            </div>

            {/* Structured Content Workspace */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-base text-slate-800 font-bold">
                            {getMedicationName(medRequest)}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 grid grid-cols-2 gap-6 text-sm">
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Order Status</div>
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${medRequest.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                                }`}>
                                {medRequest.status || 'unknown'}
                            </span>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Prescription Intent</div>
                            <span className="inline-block bg-blue-50 text-blue-700 font-mono text-[11px] px-1.5 py-0.5 rounded border border-blue-100 uppercase font-semibold">
                                {medRequest.intent || 'order'}
                            </span>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Patient Subject</div>
                            <div className="mt-1">
                                {patientId ? (
                                    <Link
                                        to={`/patient/${patientId}`}
                                        className="text-blue-600 hover:text-blue-800 hover:underline font-semibold flex items-center gap-1 text-[13.5px]"
                                    >
                                        To: 👤 {patientName}
                                    </Link>
                                ) : (
                                    <span className="text-slate-700 font-medium">{patientName}</span>
                                )}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Authored On Date</div>
                            <div className="font-semibold text-slate-800">{medRequest.authoredOn?.split('T')[0] || '—'}</div>
                        </div>
                    </CardContent>
                </Card>

                {/* JSON Trace Blueprint Canvas */}
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="py-3 border-b border-slate-100">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                        <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
                            {JSON.stringify(medRequest, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}