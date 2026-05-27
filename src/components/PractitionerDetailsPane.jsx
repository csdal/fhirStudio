// src/components/PractitionerDetailsPane.jsx
import { useEffect, useState } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";



export default function PractitionerDetailsPane({ id, onEdit }) {
    const [practitioner, setPractitioner] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const data = await fetchFHIR(`/Practitioner/${id}`);
                setPractitioner(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (id) loadData();
    }, [id]);

    const phone = practitioner?.telecom?.find(t => t.system === 'phone')?.value;
    const email = practitioner?.telecom?.find(t => t.system === 'email')?.value;
    const address = practitioner?.address?.[0];
    const role = practitioner?.extension?.find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/practitioner-role')?.valueString;
    const specialty = practitioner?.extension?.find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/practitioner-specialty')?.valueString;
    const license = practitioner?.identifier?.[0]?.value;
    const qualification = practitioner?.qualification?.[0]?.code?.text;

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading provider resource matrices...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500">Error: {error}</div>;
    if (!practitioner) return <div className="flex-1 flex justify-center items-center text-slate-400">Practitioner not found.</div>;

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Practitioner Core Registry Profile
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{practitioner.id}</span>
                    {practitioner.active === false && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] uppercase tracking-wider font-bold">Inactive</span>}
                </div>
                <Button onClick={() => onEdit(practitioner)} variant="outline" className="h-8 text-[12px] text-blue-600 border-blue-200 hover:bg-blue-50">
                    ✏️ Edit Practitioner
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-xl text-slate-800 flex items-center gap-3">
                            <span className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-lg border border-blue-200 shadow-sm">
                                🩺
                            </span>
                            <div>
                                <div>{practitioner.name?.[0]?.given?.join(' ')} {practitioner.name?.[0]?.family}</div>
                                <div className="text-[12px] text-slate-500 font-normal mt-0.5 capitalize">
                                    {practitioner.gender || 'unspecified gender'} • Born {practitioner.birthDate || 'No DOB listed'}
                                </div>
                            </div>
                            <div className="border-t border-slate-100 pt-4 mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-slate-50/50 p-3 rounded-lg">
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-0.5">📋 License / ID</div>
                                    <div className="font-medium text-slate-800 font-mono text-xs">{license || '—'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-0.5">🎓 Credentials</div>
                                    <div className="font-semibold text-slate-800">{qualification || '—'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-0.5">💼 Assigned Role</div>
                                    <div className="font-semibold text-blue-700">{role || '—'}</div>
                                </div>
                                <div>
                                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-0.5">🔬 Specialty</div>
                                    <div className="font-semibold text-purple-700">{specialty || '—'}</div>
                                </div>
                            </div>

                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 flex flex-wrap gap-x-12 gap-y-6 text-sm">

                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5">📞 Office Phone</div>
                            <div className="font-medium text-slate-800">{phone || '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5">✉️ Secure Email</div>
                            <div className="font-medium text-slate-800">{email || '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5">📍 Practice Location</div>
                            <div className="font-medium text-slate-800 leading-snug">
                                {address ? (
                                    <>
                                        <div>{address.line?.[0]}</div>
                                        <div>{[address.city, address.state, address.postalCode].filter(Boolean).join(', ')}</div>
                                        <div>{address.country}</div>
                                    </>
                                ) : '—'}
                            </div>
                        </div>


                    </CardContent>
                </Card>

                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="py-3 border-b border-slate-100">
                        <CardTitle className="text-xs font-bold text-slate-400 tracking-wider uppercase">Resource Payload JSON</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                        <pre className="text-[11.5px] font-mono bg-[#0f1117] text-[#abb2bf] p-4 rounded-lg overflow-x-auto border border-slate-800 leading-relaxed max-h-96">
                            {JSON.stringify(practitioner, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}