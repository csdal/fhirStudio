import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConditionForm from './ConditionForm';
import ConditionDetailsPane from './ConditionDetailsPane';

export default function ConditionsView() {
    const { condId } = useParams();
    const navigate = useNavigate();

    const [conditions, setConditions] = useState([]);
    const [patientMap, setPatientMap] = useState({});
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [conditionToEdit, setConditionToEdit] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('/Condition?_count=10&_include=Condition:subject');

    const loadConditions = (url) => {
        setLoading(true);
        setError(null);

        let targetUrl = url;
        if (!targetUrl.includes('_include=Condition:subject') && !targetUrl.includes('_include=Condition:patient')) {
            targetUrl += (targetUrl.includes('?') ? '&' : '?') + '_include=Condition:subject';
        }
        setCurrentUrl(targetUrl);

        fetchFHIR(targetUrl).then(bundle => {
            const entries = bundle.entry || [];
            const condResources = entries.filter(e => e.resource?.resourceType === 'Condition').map(e => e.resource);
            const patientResources = entries.filter(e => e.resource?.resourceType === 'Patient').map(e => e.resource);

            const newPatientMap = { ...patientMap };
            patientResources.forEach(p => {
                const given = p.name?.[0]?.given?.join(' ') || '';
                const family = p.name?.[0]?.family || '';
                newPatientMap[p.id] = `${given} ${family}`.trim() || `Patient #${p.id}`;
            });

            setPatientMap(newPatientMap);
            setConditions(condResources);
            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadConditions(currentUrl);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        const query = search.trim() ? `/Condition?code=${encodeURIComponent(search)}&_count=${pageSize}` : `/Condition?_count=${pageSize}`;
        loadConditions(query);
        navigate('/conditions');
        setIsFormOpen(false);
    };

    const handleClear = () => {
        setSearch('');
        loadConditions(`/Condition?_count=${pageSize}`);
        navigate('/conditions');
        setIsFormOpen(false);
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim() ? `/Condition?code=${encodeURIComponent(search)}&_count=${newSize}` : `/Condition?_count=${newSize}`;
        loadConditions(query);
    };

    const handleEdit = (condObj) => {
        setConditionToEdit(condObj);
        setIsFormOpen(true);
    };

    const handleFormSuccess = () => {
        setIsFormOpen(false);
        loadConditions(currentUrl);
    };

    const getPatientName = (c) => {
        const ref = c.subject?.reference || c.patient?.reference;
        if (!ref) return 'No Subject Link';
        const id = ref.split('/').pop();
        return patientMap[id] || c.subject?.display || `Patient ID: ${id}`;
    };

    const getPatientId = (c) => {
        return (c.subject?.reference || c.patient?.reference)?.split('/').pop() || null;
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANEL --- */}
            <div className="w-[320px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
                <div className="p-3 border-b border-slate-100 flex flex-col gap-2 bg-slate-50/50">
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <div className="relative flex-1">
                            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search condition code..." className="h-8 text-[13px] bg-white pr-8" />
                            {search && (
                                <button type="button" onClick={handleClear} className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700 font-bold text-[14px]">
                                    ✕
                                </button>
                            )}
                        </div>
                        <Button type="submit" variant="secondary" className="h-8 px-3 text-[12px] bg-slate-200 text-slate-800">Search</Button>
                    </form>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}
                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Loading health summary entries...</div>
                    ) : conditions.length === 0 ? (
                        <div className="p-4 text-sm text-slate-400 text-center">No conditions found.</div>
                    ) : (
                        conditions.map(c => {
                            const isSelected = condId === String(c.id);
                            const pId = getPatientId(c);
                            const cStatus = c.clinicalStatus?.coding?.[0]?.code || 'unknown';

                            return (
                                <div
                                    key={c.id}
                                    onClick={() => { setIsFormOpen(false); navigate(`/conditions/${c.id}`); }}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 items-start ${isSelected && !isFormOpen ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'}`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className={`text-[13.5px] font-semibold truncate ${isSelected && !isFormOpen ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {c.code?.text || c.code?.coding?.[0]?.display || 'Unnamed Pathology'}
                                        </div>

                                        <div className="text-[12px] mt-0.5 font-medium text-slate-700 hover:text-blue-600 truncate">
                                            👤 {pId ? (
                                                <Link to={`/patient/${pId}`} onClick={(e) => e.stopPropagation()} className="hover:underline text-blue-600 font-medium">
                                                    {getPatientName(c)}
                                                </Link>
                                            ) : getPatientName(c)}
                                        </div>

                                        <div className="text-[10px] text-slate-400 font-mono mt-2 flex justify-between items-center">
                                            <span className={`px-1.5 rounded uppercase font-bold text-[9px] ${['active', 'recurrence', 'relapse'].includes(cStatus) ? 'bg-red-50 text-red-700' : 'bg-slate-50 text-slate-600'}`}>
                                                {cStatus}
                                            </span>
                                            <span>{c.onsetDateTime?.split('T')[0] || '—'}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadConditions(prevUrl)}>← Prev</Button>
                    <select value={pageSize} onChange={handlePageSizeChange} className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer">
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadConditions(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANEL --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {isFormOpen ? (
                    <div className="p-6 overflow-y-auto">
                        <ConditionForm
                            condition={conditionToEdit}
                            onSuccess={handleFormSuccess}
                            onCancel={() => { setIsFormOpen(false); if (!conditionToEdit && condId) navigate(`/conditions/${condId}`); }}
                        />
                    </div>
                ) : condId ? (
                    <ConditionDetailsPane condId={condId} onEdit={handleEdit} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">📋</div>
                        <div className="text-[14px] font-medium text-slate-600">No Condition Selected</div>
                        <div className="text-[13px]">Select a diagnostic profile item to view full execution timelines.</div>
                    </div>
                )}
            </div>
        </div>
    );
}