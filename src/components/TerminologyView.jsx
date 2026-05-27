import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import TerminologyDetailsPane from './TerminologyDetailsPane';

export default function TerminologyView() {
    const { resourceType, resourceId } = useParams();
    const navigate = useNavigate();

    // Fallback to CodeSystem if no resourceType parameter is present in URL context
    const activeResourceType = resourceType || 'CodeSystem';

    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState(`/${activeResourceType}?_count=10`);

    // Reload data whenever the active tab type changes
    useEffect(() => {
        const defaultUrl = `/${activeResourceType}?_count=${pageSize}`;
        setCurrentUrl(defaultUrl);
        loadResources(defaultUrl);
        setSearch('');
    }, [activeResourceType]);

    const loadResources = (url) => {
        setLoading(true);
        setError(null);
        setCurrentUrl(url);

        fetchFHIR(url).then(bundle => {
            const entries = bundle.entry || [];
            const extractedResources = entries.map(e => e.resource).filter(Boolean);

            setResources(extractedResources);
            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    const handleSearch = (e) => {
        if (e) e.preventDefault();
        const query = search.trim()
            ? `/${activeResourceType}?title=${encodeURIComponent(search.trim())}&_count=${pageSize}`
            : `/${activeResourceType}?_count=${pageSize}`;

        loadResources(query);
        // Explicitly navigate to the list view of the active type without pulling sub-segment IDs
        navigate(`/terminology/${activeResourceType}`);
    };

    const handleClear = () => {
        setSearch('');
        const clearQuery = `/${activeResourceType}?_count=${pageSize}`;
        loadResources(clearQuery);
        navigate(`/terminology/${activeResourceType}`);
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim()
            ? `/${activeResourceType}?title=${encodeURIComponent(search.trim())}&_count=${newSize}`
            : `/${activeResourceType}?_count=${newSize}`;
        loadResources(query);
    };

    const statusBadgeStyles = {
        active: 'bg-green-50 text-green-700 border-green-200',
        draft: 'bg-amber-50 text-amber-700 border-amber-200',
        retired: 'bg-red-50 text-red-700 border-red-200'
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANEL: Master List Workspace Roster --- */}
            <div className="w-[360px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">

                {/* Resource Selection Tabs */}
                <div className="flex px-2 pt-2 gap-1 border-b border-slate-200 bg-slate-50/50 select-none">
                    <button
                        type="button"
                        onClick={() => navigate('/terminology/CodeSystem')}
                        className={`px-3 py-2 text-[12px] font-bold rounded-t-md transition-colors ${activeResourceType === 'CodeSystem' ? 'bg-white border-t border-l border-r border-slate-200 text-blue-700 -mb-[1px]' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}
                    >
                        Code System
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/terminology/ConceptMap')}
                        className={`px-3 py-2 text-[12px] font-bold rounded-t-md transition-colors ${activeResourceType === 'ConceptMap' ? 'bg-white border-t border-l border-r border-slate-200 text-blue-700 -mb-[1px]' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}
                    >
                        Concept Map
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/terminology/ValueSet')}
                        className={`px-3 py-2 text-[12px] font-bold rounded-t-md transition-colors ${activeResourceType === 'ValueSet' ? 'bg-white border-t border-l border-r border-slate-200 text-blue-700 -mb-[1px]' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}
                    >
                        Value Sets
                    </button>
                </div>

                {/* Input Text Filter Area */}
                <div className="p-3 border-b border-slate-100 flex flex-col gap-2 bg-white">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <div className="relative flex-1">
                            <Input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder={`Search ${activeResourceType}...`}
                                className="h-8 text-[13px] bg-slate-50 pr-8 border-slate-200 focus-visible:ring-1"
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
                        <Button type="submit" variant="secondary" className="h-8 px-3 text-[12px] bg-slate-200 text-slate-800 hover:bg-slate-300">
                            Search
                        </Button>
                    </form>
                </div>

                {/* Resource Items List */}
                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}

                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Querying standard dictionaries...</div>
                    ) : resources.length === 0 ? (
                        <div className="p-4 text-sm text-slate-400 text-center">No terminology structures found.</div>
                    ) : (
                        resources.map(res => {
                            const isSelected = resourceId === String(res.id);
                            const rStatus = res.status || 'unknown';

                            return (
                                <div
                                    key={res.id}
                                    onClick={() => navigate(`/terminology/${activeResourceType}/${res.id}`)}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex flex-col gap-1.5 ${isSelected ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                                        }`}
                                >
                                    <div className="flex justify-between items-start gap-2">
                                        <div className={`text-[13px] font-semibold truncate ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {res.title || res.name || 'Unnamed Dictionary Resource'}
                                        </div>
                                        <span className={`px-1.5 py-0.2 text-[9px] rounded font-bold uppercase border shrink-0 ${statusBadgeStyles[rStatus] || 'bg-slate-50 text-slate-500'}`}>
                                            {rStatus}
                                        </span>
                                    </div>

                                    <div className="text-[11px] text-slate-500 truncate font-mono">
                                        {res.url || 'No Reference URL'}
                                    </div>

                                    <div className="text-[10px] text-slate-400 mt-1 flex justify-between items-center">
                                        <span className="font-semibold text-slate-600 truncate max-w-[200px]">{res.publisher || 'Unknown Publisher'}</span>
                                        <span>v{res.version || '1.0'}</span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Pagination Layer */}
                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadResources(prevUrl)}>← Prev</Button>
                    <select value={pageSize} onChange={handlePageSizeChange} className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer">
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadResources(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL: Details Data Mapping Area --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {resourceId ? (
                    <TerminologyDetailsPane resourceType={activeResourceType} resourceId={resourceId} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">📚</div>
                        <div className="text-[14px] font-medium text-slate-600">No Terminology Artifact Selected</div>
                        <div className="text-[13px]">Select a dictionary set from the index tree to view clinical mappings.</div>
                    </div>
                )}
            </div>
        </div>
    );
}