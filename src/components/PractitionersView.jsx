import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PractitionerForm from './PractitionerForm';
import PractitionerDetailsPane from './PractitionerDetailsPane';

export default function PractitionersView() {
    const { pracId } = useParams();
    const navigate = useNavigate();

    const [practitioners, setPractitioners] = useState([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [practitionerToEdit, setPatientToEdit] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    const [pageSize, setPageSize] = useState(10);
    const [nextUrl, setNextUrl] = useState(null);
    const [prevUrl, setPrevUrl] = useState(null);
    const [currentUrl, setCurrentUrl] = useState('/Practitioner?_count=10');

    const loadPractitioners = (url) => {
        setLoading(true);
        setError(null);
        setCurrentUrl(url);

        fetchFHIR(url).then(bundle => {
            setPractitioners(bundle.entry?.map(e => e.resource) || []);
            setNextUrl(bundle.link?.find(l => l.relation === 'next')?.url || null);
            setPrevUrl(bundle.link?.find(l => l.relation === 'previous')?.url || null);
            setLoading(false);
        }).catch(err => {
            setError(err.message);
            setLoading(false);
        });
    };

    useEffect(() => {
        loadPractitioners(currentUrl);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        const query = search.trim() ? `/Practitioner?name=${encodeURIComponent(search)}&_count=${pageSize}` : `/Practitioner?_count=${pageSize}`;
        loadPractitioners(query);
        navigate('/practitioners');
        setIsFormOpen(false);
    };

    const handleClear = () => {
        setSearch('');
        loadPractitioners(`/Practitioner?_count=${pageSize}`);
        navigate('/practitioners');
        setIsFormOpen(false);
    };

    const handlePageSizeChange = (e) => {
        const newSize = e.target.value;
        setPageSize(newSize);
        const query = search.trim() ? `/Practitioner?name=${encodeURIComponent(search)}&_count=${newSize}` : `/Practitioner?_count=${newSize}`;
        loadPractitioners(query);
    };

    const handleCreateNew = () => {
        navigate('/practitioners');
        setPatientToEdit(null);
        setIsFormOpen(true);
    };

    const handleEdit = (pracObj) => {
        setPatientToEdit(pracObj);
        setIsFormOpen(true);
    };

    const handleFormSuccess = () => {
        setIsFormOpen(false);
        loadPractitioners(currentUrl);
    };

    return (
        <div className="flex-1 flex overflow-hidden h-full">
            {/* --- LEFT PANE: Master Registry List --- */}
            <div className="w-[320px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
                <div className="p-3 border-b border-slate-100 flex flex-col gap-2 bg-slate-50/50">
                    <Button onClick={handleCreateNew} className="w-full text-[12.5px] h-9 bg-blue-600 hover:bg-blue-700 text-white">
                        + Add New Practitioner
                    </Button>
                    <form onSubmit={handleSearch} className="flex gap-2 mt-1">
                        <div className="relative flex-1">
                            <Input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Search by name..."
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
                        <Button type="submit" variant="secondary" className="h-8 px-3 text-[12px] bg-slate-200 text-slate-800">Search</Button>
                    </form>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {error && <div className="p-3 m-2 text-xs text-red-600 bg-red-50 rounded border border-red-100">{error}</div>}
                    {loading ? (
                        <div className="p-4 text-sm text-slate-500 text-center animate-pulse">Loading clinicians...</div>
                    ) : practitioners.length === 0 ? (
                        <div className="p-4 text-sm text-slate-400 text-center">No practitioners found.</div>
                    ) : (
                        practitioners.map(p => {
                            const isSelected = pracId === String(p.id);
                            return (
                                <div
                                    key={p.id}
                                    onClick={() => {
                                        setIsFormOpen(false);
                                        navigate(`/practitioners/${p.id}`);
                                    }}
                                    className={`p-3 border-b border-slate-100 cursor-pointer transition-colors flex gap-3 items-start ${isSelected && !isFormOpen ? 'bg-[#eff6ff] border-l-2 border-l-blue-600' : 'hover:bg-slate-50 border-l-2 border-l-transparent'}`}
                                >
                                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-[11.5px] font-bold text-slate-600 shrink-0 mt-0.5">
                                        {p.name?.[0]?.given?.[0]?.[0] || 'P'}
                                    </div>
                                    <div className="min-w-0">
                                        <div className={`text-[13.5px] font-semibold truncate ${isSelected && !isFormOpen ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {p.name?.[0]?.given?.join(' ')} {p.name?.[0]?.family}
                                        </div>
                                        <div className="text-[11.5px] text-slate-500 capitalize mt-0.5">
                                            {p.gender || 'Unknown'} • {p.birthDate || 'No DOB Listed'}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!prevUrl || loading} onClick={() => loadPractitioners(prevUrl)}>← Prev</Button>

                    <select
                        value={pageSize}
                        onChange={handlePageSizeChange}
                        className="text-[10px] text-slate-500 font-mono bg-white px-2 py-1 rounded border border-slate-200 focus:outline-none cursor-pointer"
                    >
                        <option value={10}>Limit: 10</option>
                        <option value={30}>Limit: 30</option>
                        <option value={50}>Limit: 50</option>
                    </select>

                    <Button variant="outline" className="h-7 text-[11px] px-2 bg-white" disabled={!nextUrl || loading} onClick={() => loadPractitioners(nextUrl)}>Next →</Button>
                </div>
            </div>

            {/* --- RIGHT PANE: Detail / Active Form Workspace --- */}
            <div className="flex-1 bg-[#f5f6f8] flex flex-col overflow-hidden h-full">
                {isFormOpen ? (
                    <div className="p-6 overflow-y-auto">
                        <PractitionerForm
                            practitioner={practitionerToEdit}
                            onSuccess={handleFormSuccess}
                            onCancel={() => {
                                setIsFormOpen(false);
                                if (!practitionerToEdit && pracId) navigate(`/practitioners/${pracId}`);
                            }}
                        />
                    </div>
                ) : pracId ? (
                    <PractitionerDetailsPane id={pracId} onEdit={handleEdit} />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400 flex-col gap-3">
                        <div className="text-4xl opacity-20">%5C🩺</div>
                        <div className="text-[14px] font-medium text-slate-600">No Practitioner Selected</div>
                        <div className="text-[13px]">Select a provider or click Add New Practitioner to begin</div>
                    </div>
                )}
            </div>
        </div>
    );
}