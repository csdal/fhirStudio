import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ObservationDetailsPane from './ObservationDetailsPane';

export default function ObservationsView() {
    const { obsId } = useParams();
    const navigate = useNavigate();

    const [observations, setObservations] = useState([]);
    const [patientMap, setPatientMap] = useState({}); // Stores matching patient names
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('/Observation?_sort=-date&_count=10&_include=Observation:subject');

    const loadObservations = (url) => {
        setLoading(true);
        setError(null);

        // Ensure the query always includes subject resources if not explicitly present
        let targetUrl = url;
        if (!targetUrl.includes('_include=Observation:subject')) {
            targetUrl += (targetUrl.includes('?') ? '&' : '?') + '_include=Observation:subject';
        }
        setCurrentUrl(targetUrl);

        fetchFHIR(targetUrl).then(bundle => {
            const entries = bundle.entry || [];

            // Separate Observations and Included Patients
            const obsResources = entries.filter(e => e.resource?.resourceType === 'Observation').map(e => e.resource);
            const patientResources = entries.filter(e => e.resource?.resourceType === 'Patient').map(e => e.resource);

            // Map patient IDs to Full Names
            const newPatientMap = { ...patientMap };
            patientResources.forEach(p => {
                const given = p.name?.[0]?.given?.join(' ') || '';
                const family = p.name?.[0]?.family || '';
                newPatientMap[p.id] = `${given} ${family}`.trim() || 'Unknown Patient';
            });

            setPatientMap(newPatientMap);
            setObservations(obsResources);
            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadObservations(currentUrl);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        const query = search.trim()
            ? `/Observation?code=${encodeURIComponent(search)}&_sort=-date&_count=${pageSize}`
            : `/Observation?_sort=-date&_count=${pageSize}`;
        loadObservations(query);
        navigate('/observations');
    };

    const handleClear = () => {
        setSearch('');
        loadObservations(`/Observation?_sort=-date&_count=${pageSize}`);
        navigate('/observations');
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim()
            ? `/Observation?code=${encodeURIComponent(search)}&_sort=-date&_count=${newSize}`
            : `/Observation?_sort=-date&_count=${newSize}`;
        loadObservations(query);
    };

    // Helper to resolve name from standard reference strings (e.g. "Patient/123")
    const getPatientName = (observation) => {
        const ref = observation.subject?.reference;
        if (!ref) return 'No Patient Linked';
        const id = ref.split('/').pop();
        return patientMap[id] || observation.subject?.display || `Patient ID: ${id}`;
    };

    const getPatientId = (observation) => {
        return observation.subject?.reference?.split('/').pop() || null;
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
                                placeholder="Search LOINC code..."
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
                            Search
                        </Button>
                    </form>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}

                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Loading observations...</div>
                    ) : observations.length === 0 ? (
                        <div className="p-4 text-sm text-slate-400 text-center">No observation logs found.</div>
                    ) : (
                        observations.map(o => {
                            const isSelected = obsId === String(o.id);
                            const pId = getPatientId(o);

                            return (
                                <div
                                    key={o.id}
                                    onClick={() => navigate(`/observations/${o.id}`)}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 items-start ${isSelected ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                                        }`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className={`text-[13.5px] font-semibold truncate ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {o.code?.text || o.code?.coding?.[0]?.display || 'Unnamed Evaluation'}
                                        </div>

                                        {/* Clickable Full Name Shortcut */}
                                        <div className="text-[12px] mt-0.5 font-medium text-slate-700 hover:text-blue-600 truncate">
                                            👤 {pId ? (
                                                <Link
                                                    to={`/patient/${pId}`}
                                                    onClick={(e) => e.stopPropagation()} // Stop row item switch
                                                    className="hover:underline text-blue-600 font-medium"
                                                >
                                                    {getPatientName(o)}
                                                </Link>
                                            ) : getPatientName(o)}
                                        </div>

                                        <div className="text-[11.5px] font-mono text-slate-600 mt-1 font-bold">
                                            {o.valueQuantity ? `${o.valueQuantity.value} ${o.valueQuantity.unit || ''}` : o.component ? 'Compound Profile' : 'No Value'}
                                        </div>
                                        <div className="text-[10px] text-slate-400 font-mono mt-1 flex justify-between">
                                            <span>ID: {o.id}</span>
                                            <span>{o.effectiveDateTime?.split('T')[0] || '—'}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadObservations(prevUrl)}>← Prev</Button>
                    <select value={pageSize} onChange={handlePageSizeChange} className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer">
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadObservations(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {obsId ? (
                    <ObservationDetailsPane obsId={obsId} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">🔬</div>
                        <div className="text-[14px] font-medium text-slate-600">No Observation Selected</div>
                        <div className="text-[13px]">Select a clinical artifact from the left pane to view resource data</div>
                    </div>
                )}
            </div>
        </div>
    );
}