import { useEffect, useState } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function PatientList() {
    const [patients, setPatients] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchFHIR('/Patient?_count=10')
            .then(data => {
                setPatients(data.entry?.map(e => e.resource) || []);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, []);

    return (
        <Card className="w-full shadow-sm">
            <CardHeader>
                <CardTitle className="text-lg font-medium">Resource Directives: Patients</CardTitle>
            </CardHeader>
            <CardContent>
                {loading && <p className="text-sm text-slate-500 animate-pulse">Querying endpoint entities...</p>}
                {error && <p className="text-sm text-red-600 font-medium">Error: {error}</p>}

                {!loading && !error && (
                    <div className="relative w-full overflow-auto">
                        <table className="w-full caption-bottom text-sm border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70 text-left font-medium text-slate-500">
                                    <th className="h-10 px-4 align-middle">Identifier ID</th>
                                    <th className="h-10 px-4 align-middle">Demographic Name</th>
                                    <th className="h-10 px-4 align-middle">Gender</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {patients.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="h-24 text-center text-slate-400 italic">No resource configurations matched the query.</td>
                                    </tr>
                                ) : (
                                    patients.map(p => (
                                        <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="p-4 font-mono text-xs text-slate-500">{p.id}</td>
                                            <td className="p-4 font-medium text-blue-600">
                                                {p.name?.[0]?.given?.join(' ') || ''} {p.name?.[0]?.family || 'Unnamed'}
                                            </td>
                                            <td className="p-4 capitalize text-slate-600">{p.gender || 'unspecified'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}