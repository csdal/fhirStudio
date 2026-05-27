// src/components/ClaimsView.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ClaimDetailsPane from './ClaimDetailsPane';

export default function ClaimsView() {
    const { claimId } = useParams();
    const navigate = useNavigate();

    const [claims, setClaims] = useState([]);
    const [patientMap, setPatientMap] = useState({});
    const [providerMap, setProviderMap] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('/Claim?_sort=-created&_count=10&_include=Claim:patient&_include=Claim:provider');

    const loadClaims = (url) => {
        setLoading(true);
        setError(null);

        let targetUrl = url;
        if (!targetUrl.includes('_sort=-created')) {
            targetUrl += (targetUrl.includes('?') ? '&' : '?') + '_sort=-created';
        }
        setCurrentUrl(targetUrl);

        fetchFHIR(targetUrl).then(bundle => {
            const entries = bundle.entry || [];
            const claimResources = entries.filter(e => e.resource?.resourceType === 'Claim').map(e => e.resource);
            const patientResources = entries.filter(e => e.resource?.resourceType === 'Patient').map(e => e.resource);
            const practitionerResources = entries.filter(e => e.resource?.resourceType === 'Practitioner').map(e => e.resource);
            const organizationResources = entries.filter(e => e.resource?.resourceType === 'Organization').map(e => e.resource);

            // Map Patient Context references
            const newPatientMap = { ...patientMap };
            patientResources.forEach(p => {
                newPatientMap[p.id] = `${p.name?.[0]?.given?.join(' ') || ''} ${p.name?.[0]?.family || ''}`.trim();
            });

            // Map Provider Context references
            const newProviderMap = { ...providerMap };
            practitionerResources.forEach(pr => {
                newProviderMap[pr.id] = `${pr.name?.[0]?.given?.join(' ') || ''} ${pr.name?.[0]?.family || ''}`.trim();
            });
            organizationResources.forEach(org => {
                newProviderMap[org.id] = org.name;
            });

            setPatientMap(newPatientMap);
            setProviderMap(newProviderMap);
            setClaims(claimResources);

            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadClaims(currentUrl);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        const query = search.trim() ? `/Claim?_sort=-created&status=${encodeURIComponent(search)}&_count=${pageSize}` : `/Claim?_sort=-created&_count=${pageSize}`;
        loadClaims(query);
        navigate('/claims');
    };

    const handleClear = () => {
        setSearch('');
        loadClaims(`/Claim?_sort=-created&_count=${pageSize}`);
        navigate('/claims');
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim() ? `/Claim?_sort=-created&status=${encodeURIComponent(search)}&_count=${newSize}` : `/Claim?_sort=-created&_count=${newSize}`;
        loadClaims(query);
    };

    const getPatientName = (c) => {
        const id = c.patient?.reference?.split('/').pop();
        return patientMap[id] || c.patient?.display || `Patient ID: ${id}`;
    };

    const getPatientId = (c) => {
        return c.patient?.reference?.split('/').pop() || null;
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANEL: Master List --- */}
            <div className="w-[320px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
                <div className="p-3 border-b border-slate-100 flex flex-col gap-2 bg-slate-50/50">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <div className="relative flex-1">
                            <Input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Filter by status (active...)"
                                className="h-8 text-[13px] bg-white pr-8"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700 font-bold text-[14px]"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                        <Button type="submit" variant="secondary" className="h-8 px-3 text-[12px] bg-slate-200 text-slate-800">
                            Filter
                        </Button>
                    </form>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}

                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Loading claim logs...</div>
                    ) : claims.length === 0 ? null : (
                        claims.map(c => {
                            const isSelected = claimId === String(c.id);
                            const pId = getPatientId(c);
                            const totalAmt = c.total?.value !== undefined ? `${c.total.value} ${c.total.currency || ''}` : 'No Amount';

                            return (
                                <div
                                    key={c.id}
                                    onClick={() => navigate(`/claims/${c.id}`)}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 items-start ${isSelected ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                                        }`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className={`text-[13.5px] font-semibold truncate ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {c.type?.coding?.[0]?.display || c.type?.text || 'Medical Claims Log'}
                                        </div>

                                        <div className="text-[12px] mt-0.5 font-medium text-slate-700 hover:text-blue-600 truncate">
                                            👤 {pId ? (
                                                <Link
                                                    to={`/patient/${pId}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="hover:underline text-blue-600 font-medium"
                                                >
                                                    {getPatientName(c)}
                                                </Link>
                                            ) : getPatientName(c)}
                                        </div>

                                        <div className="text-[11.5px] font-bold text-slate-900 mt-1 font-mono">
                                            {totalAmt}
                                        </div>
                                        <div className="text-[10px] text-slate-400 font-mono mt-1 flex justify-between">
                                            <span className={`px-1 rounded text-[9px] uppercase font-bold ${c.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-slate-50 text-slate-600'}`}>
                                                {c.status}
                                            </span>
                                            <span>{c.created?.split('T')[0] || '—'}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadClaims(prevUrl)}>← Prev</Button>
                    <select value={pageSize} onChange={handlePageSizeChange} className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer">
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadClaims(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL: Details View Area --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {claimId ? (
                    <ClaimDetailsPane claimId={claimId} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">🧾</div>
                        <div className="text-[14px] font-medium text-slate-600">No Claim Selected</div>
                    </div>
                )}
            </div>
        </div>
    );
}