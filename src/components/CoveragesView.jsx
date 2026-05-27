// src/components/CoveragesView.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CoverageDetailsPane from './CoverageDetailsPane';

export default function CoveragesView() {
    const { covId } = useParams();
    const navigate = useNavigate();

    const [coverages, setCoverages] = useState([]);
    const [patientMap, setPatientMap] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('/Coverage?_count=10&_include=Coverage:beneficiary');

    const loadCoverages = (url) => {
        setLoading(true);
        setError(null);
        setCurrentUrl(url);

        fetchFHIR(url).then(bundle => {
            const entries = bundle.entry || [];
            const coverageResources = entries.filter(e => e.resource?.resourceType === 'Coverage').map(e => e.resource);
            const patientResources = entries.filter(e => e.resource?.resourceType === 'Patient').map(e => e.resource);

            // Resolve Patient identities mapping structures
            const newPatientMap = { ...patientMap };
            patientResources.forEach(p => {
                newPatientMap[p.id] = `${p.name?.[0]?.given?.join(' ') || ''} ${p.name?.[0]?.family || ''}`.trim();
            });

            setPatientMap(newPatientMap);
            setCoverages(coverageResources);

            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadCoverages(currentUrl);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        const query = search.trim() ? `/Coverage?status=${encodeURIComponent(search)}&_count=${pageSize}` : `/Coverage?_count=${pageSize}`;
        loadCoverages(query);
        navigate('/coverage');
    };

    const handleClear = () => {
        setSearch('');
        loadCoverages(`/Coverage?_count=${pageSize}`);
        navigate('/coverage');
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim() ? `/Coverage?status=${encodeURIComponent(search)}&_count=${newSize}` : `/Coverage?_count=${newSize}`;
        loadCoverages(query);
    };

    const getPatientName = (cov) => {
        const id = cov.beneficiary?.reference?.split('/').pop();
        return patientMap[id] || cov.beneficiary?.display || `Patient ID: ${id}`;
    };

    const getPatientId = (cov) => {
        return cov.beneficiary?.reference?.split('/').pop() || null;
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANEL: Master List Workspace Roster --- */}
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
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Loading benefit catalogs...</div>
                    ) : coverages.length === 0 ? null : (
                        coverages.map(c => {
                            const isSelected = covId === String(c.id);
                            const pId = getPatientId(c);

                            return (
                                <div
                                    key={c.id}
                                    onClick={() => navigate(`/coverage/${c.id}`)}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 items-start ${isSelected ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                                        }`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className={`text-[13.5px] font-semibold truncate ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {c.type?.coding?.[0]?.display || c.type?.text || 'Health Benefit Plan'}
                                        </div>

                                        <div className="text-[12px] mt-0.5 font-medium text-slate-700 hover:text-blue-600 truncate">
                                            Beneficiary: {pId ? (
                                                <Link
                                                    to={`/patient/${pId}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="hover:underline text-blue-600 font-medium"
                                                >
                                                    {getPatientName(c)}
                                                </Link>
                                            ) : getPatientName(c)}
                                        </div>

                                        <div className="text-[11.5px] font-mono text-slate-500 mt-1 truncate">
                                            ID/Policy: <span className="font-bold text-slate-800">{c.subscriberId || '—'}</span>
                                        </div>

                                        <div className="text-[10px] text-slate-400 font-mono mt-1.5 flex justify-between items-center">
                                            <span className={`px-1.5 rounded text-[9px] uppercase font-bold tracking-wide border ${c.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-50 text-slate-600'
                                                }`}>
                                                {c.status}
                                            </span>
                                            <span>ID: {c.id}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Table Footnote Pagination Layer */}
                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadCoverages(prevUrl)}>← Prev</Button>
                    <select value={pageSize} onChange={handlePageSizeChange} className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer">
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadCoverages(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL: Active Details Node Workspace --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {covId ? (
                    <CoverageDetailsPane covId={covId} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">🛡️</div>
                        <div className="text-[14px] font-medium text-slate-600">No Coverage Record Selected</div>
                    </div>
                )}
            </div>
        </div>
    );
}