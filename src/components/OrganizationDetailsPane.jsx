// src/components/OrganizationDetailsPane.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function OrganizationDetailsPane({ id, onEdit, onAddChild }) {
    const [org, setOrg] = useState(null);
    const [parentName, setParentName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadOrganizationMetadata = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await fetchFHIR(`/Organization/${id}`);
                setOrg(data);

                // Fetch parent organization metadata if a reference relationship exists
                const parentRef = data.partOf?.reference;
                if (parentRef && parentRef.startsWith('Organization/')) {
                    const pId = parentRef.split('/').pop();
                    try {
                        const pData = await fetchFHIR(`/Organization/${pId}`);
                        setParentName(pData.name || `Facility Registry #${pId}`);
                    } catch {
                        setParentName(`Facility Reference: ${pId}`);
                    }
                } else {
                    setParentName('');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (id) loadOrganizationMetadata();
    }, [id]);

    const phone = org?.telecom?.find(t => t.system === 'phone')?.value;
    const email = org?.telecom?.find(t => t.system === 'email')?.value;
    const address = org?.address?.[0];
    const parentId = org?.partOf?.reference?.split('/').pop();

    if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading corporate entity infrastructure...</div>;
    if (error) return <div className="flex-1 flex justify-center items-center text-red-500">Error: {error}</div>;
    if (!org) return <div className="flex-1 flex justify-center items-center text-slate-400">Organization node not found</div>;

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
                <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
                    Organization Node Profile
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{org.id}</span>
                    {org.active === false && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] uppercase font-bold tracking-wider">Inactive</span>}
                </div>
                <div className="flex gap-2">
                    <Button onClick={() => onAddChild(org)} variant="outline" className="h-8 text-[12px] text-emerald-600 border-emerald-200 hover:bg-emerald-50">
                        🌿 + Add Child Node
                    </Button>
                    <Button onClick={() => onEdit(org)} variant="outline" className="h-8 text-[12px] text-blue-600 border-blue-200 hover:bg-blue-50">
                        ✏️ Edit Organization
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <Card className="bg-white shadow-sm border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                        <CardTitle className="text-xl text-slate-800 flex items-center gap-3">
                            <span className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-lg border border-blue-200 shadow-sm">🏥</span>
                            <div>
                                <div>{org.name}</div>
                                {parentId && (
                                    <div className="text-[12px] font-normal text-slate-500 mt-1 flex items-center gap-1">
                                        Hierarchy Parent:
                                        <Link to={`/organizations/${parentId}`} className="text-blue-600 font-semibold hover:underline">
                                            {parentName || parentId}
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 flex flex-wrap gap-x-12 gap-y-6 text-sm">
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5">📞 Facility Contact</div>
                            <div className="font-medium text-slate-800">{phone || '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5">✉️ Office Email</div>
                            <div className="font-medium text-slate-800">{email || '—'}</div>
                        </div>
                        <div>
                            <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5">📍 Office Address Location</div>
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
                            {JSON.stringify(org, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}