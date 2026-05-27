import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function ObservationDetailsPane({ obsId }) {
    const [observation, setObservation] = useState(null);
    const [patientName, setPatientName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadObservationData = async () => {
            setLoading(true);
            setError(null);
            try {
                // 1. Fetch Observation
                const obsData = await fetchFHIR(`/Observation/${obsId}`);
                setObservation(obsData);

                // 2. Resolve Referenced Patient Name Context safely
                const ref = obsData.subject?.reference;
                if (ref && ref.startsWith('Patient/')) {
                    const pId = ref.split('/').pop();
                    try {
                        const pData = await fetchFHIR(`/Patient/${pId}`);
                        const given = pData.name?.[0]?.given?.join(' ') || '';
                        const family = pData.name?.[0]?.family || '';
                        setPatientName(`${given} ${family}`.trim() || `Patient #${pId}`);
                    } catch (e) {
                        setPatientName(obsData.subject?.display || `Patient Reference: ${pId}`);
                    }
                } else {
                    setPatientName(obsData.subject?.display || 'No Patient context linked');
                }

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (obsId) loadObservationData();
    }, [obsId]);

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading clinical resource details...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500 p-6">Error: {error}</div>;
    if (!observation) return <div className="flex-1 flex justify-center items-center text-slate-400">Resource not found</div>;

    const renderValue = (obs) => {
        if (obs.valueQuantity) return `${obs.valueQuantity.value} ${obs.valueQuantity.unit || ''}`;
        if (obs.valueString) return obs.valueString;
        if (obs.component) {
            return obs.component.map((comp, idx) => {
                const name = comp.code?.text || comp.code?.coding?.[0]?.display || '';
                const val = comp.valueQuantity ? `${comp.valueQuantity.value} ${comp.valueQuantity.unit || ''}` : '';
                return <div key={idx} className="text-[13px] font-medium text-slate-700">{name}: <span className="font-bold text-slate-900">{val}</span></div>;
            });
        }
        return '—';
    };

    const patientId = observation.subject?.reference?.split('/').pop();

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Clinical Observation Artifact
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{observation.id}</span>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-base text-slate-800 font-bold">
                            {observation.code?.text || observation.code?.coding?.[0]?.display || 'Unknown Concept'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 grid grid-cols-2 gap-6 text-sm">
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Status</div>
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${observation.status === 'final' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                {observation.status}
                            </span>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Effective Execution Date</div>
                            <div className="font-semibold text-slate-800">{observation.effectiveDateTime?.split('T')[0] || '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Patient Subject Reference</div>
                            <div className="mt-1">
                                {patientId ? (
                                    <Link
                                        to={`/patient/${patientId}`}
                                        className="text-blue-600 hover:text-blue-800 hover:underline font-semibold flex items-center gap-1 text-[13.5px]"
                                    >
                                        👤 {patientName}
                                    </Link>
                                ) : (
                                    <span className="text-slate-700 font-medium">{patientName}</span>
                                )}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1">Observed Clinical Evaluation</div>
                            <div className="mt-1">{renderValue(observation)}</div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="py-3 border-b border-slate-100">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                        <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
                            {JSON.stringify(observation, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}